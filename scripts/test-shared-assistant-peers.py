#!/usr/bin/env python3
"""Run the shared assistant acceptance test with prebuilt codeg-server and codeg-mcp.

Run from the repository with Python 3.9 or later and Git on a POSIX host:
  python3 scripts/test-shared-assistant-peers.py --server /path/to/codeg-server --mcp /path/to/codeg-mcp
"""

import argparse
from contextlib import ExitStack, contextmanager
import json
import os
from pathlib import Path
import re
import secrets
import selectors
import shlex
import signal
import socket
import subprocess
import sys
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.request import ProxyHandler, Request, build_opener
import uuid


AGENT = "shared-assistant-test-acp"
PROJECT = "receiver-project"
TITLE = "Read the peer's project fixture"
DISPATCH = "shared-assistant-e2e: dispatch"
PROMPT = "shared-assistant-e2e: read the project fixture"
REQUEST_KEY = "shared-assistant-test-request"
OWNER_PROFILE = "The owner uses the private fixture alias cobalt-27."
HTTP = build_opener(ProxyHandler({}))


def require(condition, message):
    if not condition:
        raise AssertionError(message)


def until(description, probe, timeout=90):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        value = probe()
        if value:
            return value
        time.sleep(0.25)
    raise AssertionError(f"Timed out waiting for {description}")


def write_rpc(stream, message):
    stream.write(json.dumps({"jsonrpc": "2.0", **message}) + "\n")
    stream.flush()


def record(path, data):
    with path.open("a", encoding="utf-8") as log:
        log.write(json.dumps(data) + "\n")


def records(path):
    if not path.exists():
        return []
    # The fixture may be writing the last line as we poll.
    return [
        json.loads(line) for line in path.read_text().splitlines(keepends=True)
        if line.endswith("\n")
    ]


@contextmanager
def companion(server):
    env = dict(os.environ)
    env.update((item["name"], item["value"]) for item in server.get("env", []))
    with subprocess.Popen(
        [server["command"], *server.get("args", [])],
        env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True,
    ) as process:
        def request(method, params=None):
            nonlocal rpc_id
            rpc_id += 1
            write_rpc(process.stdin, {"id": rpc_id, "method": method, "params": params or {}})
            with selectors.DefaultSelector() as ready:
                ready.register(process.stdout, selectors.EVENT_READ)
                require(ready.select(15), f"codeg-mcp timed out on {method}")
            reply = json.loads(process.stdout.readline())
            require(reply.get("id") == rpc_id and "result" in reply, f"{method}: {reply}")
            return reply["result"]

        rpc_id = 0
        try:
            request("initialize", {
                "protocolVersion": "2024-11-05", "capabilities": {},
                "clientInfo": {"name": AGENT, "version": "1"},
            })
            write_rpc(process.stdin, {"method": "notifications/initialized"})
            tools = {item["name"] for item in request("tools/list")["tools"]}

            def call(name, arguments):
                require(name in tools, f"codeg-mcp did not advertise {name}")
                result = request("tools/call", {"name": name, "arguments": arguments})
                require(not result.get("isError"), f"{name}: {result}")
                return result["structuredContent"]

            yield call
        finally:
            process.terminate()
            try:
                process.wait(timeout=3)
            except subprocess.TimeoutExpired:
                process.kill()


def mock_prompt(role, state_dir, session, prompt):
    if role == "owner" and OWNER_PROFILE in prompt:
        (state_dir / "profile-loaded").touch()
    dispatch_log = state_dir / "dispatch.jsonl"
    status_match = re.search(r"shared-assistant-e2e: status ([0-9a-f-]{36})", prompt)
    if role == "owner" and DISPATCH in prompt and not dispatch_log.exists():
        with companion(session["mcp"]) as call:
            listed = call("workspace_project_list", {})
            require(listed["ok"], listed["text"])
            [host] = listed["data"]["hosts"]
            require(not host["error"], host["error"])
            [project] = [p for p in host["projects"] if Path(p["path"]).name == PROJECT]
            args = {
                "host_id": host["host_id"], "instance_id": host["instance_id"],
                "project_id": project["project_id"], "title": TITLE, "prompt": PROMPT,
                "request_key": REQUEST_KEY,
            }
            first = call("workspace_task_dispatch", args)
            replay = call("workspace_task_dispatch", args)
            conflict = call("workspace_task_dispatch", {**args, "prompt": PROMPT + " changed"})
        record(dispatch_log, {"args": args, "first": first, "replay": replay, "conflict": conflict})
        return "Workspace task proposed."
    if role == "owner" and status_match:
        operation_id = status_match[1]
        status_log = state_dir / "status.jsonl"
        if not status_log.exists():
            with companion(session["mcp"]) as call:
                status = call("workspace_task_status", {"operation_id": operation_id})
            record(status_log, status)
        return "Workspace task status checked."
    if role == "peer":
        require(PROMPT in prompt, "The peer did not receive the original task prompt")
        require(OWNER_PROFILE not in prompt, "The peer received the owner's private profile")
        cwd = Path(session["cwd"])
        require(cwd.is_relative_to(state_dir.parent), f"Unexpected project directory: {cwd}")
        result = "Read from peer checkout: " + (cwd / "fixture.txt").read_text().strip()
        record(state_dir / "runs.jsonl", {"cwd": str(cwd), "result": result})
        # While the owner is shut down, leave the running task blocked on this
        # file. An EOF also releases the mock if its own server stops.
        with selectors.DefaultSelector() as ready:
            ready.register(sys.stdin, selectors.EVENT_READ)

            def released():
                if ready.select(0):
                    raise EOFError("Peer server closed ACP stdin")
                return (state_dir / "finish").exists()

            until("the harness to release the peer task", released, timeout=150)
        with companion(session["mcp"]) as call:
            ack = call("task_complete", {"verdict": "success", "summary": result})
            require(ack["recorded"], f"The task engine rejected task_complete: {ack}")
        return "Finished reading the project fixture."
    return "Acknowledged."


def mock_agent(role, state_dir):
    sessions = {}
    for line in sys.stdin:
        request = json.loads(line)
        if "id" not in request:
            continue
        params = request.get("params", {})
        method = request["method"]
        result = {}
        try:
            if method == "initialize":
                result = {"protocolVersion": 1, "agentInfo": {"name": AGENT, "version": "1"}}
            elif method == "session/new":
                session_id = str(uuid.uuid4())
                [mcp] = [server for server in params["mcpServers"]
                         if server["name"] == "codeg-mcp"]
                sessions[session_id] = {"cwd": params["cwd"], "mcp": mcp}
                result = {"sessionId": session_id}
            elif method == "session/prompt":
                session_id = params["sessionId"]
                prompt = "\n".join(p["text"] for p in params["prompt"] if p["type"] == "text")
                reply = mock_prompt(role, state_dir, sessions[session_id], prompt)
                write_rpc(sys.stdout, {"method": "session/update", "params": {
                    "sessionId": session_id, "update": {
                        "sessionUpdate": "agent_message_chunk",
                        "content": {"type": "text", "text": reply},
                    },
                }})
                result = {"stopReason": "end_turn"}
        except Exception as error:
            record(state_dir / "agent-errors.jsonl", {"method": method, "error": str(error)})
            write_rpc(sys.stdout, {"id": request["id"], "error": {
                "code": -32603, "message": str(error),
            }})
            continue
        write_rpc(sys.stdout, {"id": request["id"], "result": result})


class Server:
    def __init__(self, root, name, binary, mcp, agent_bin, port):
        self.root = root / name
        self.root.mkdir()
        home = self.root / "home"
        home.mkdir()
        tmp = self.root / "tmp"
        tmp.mkdir()
        self.binary = binary
        self.token = secrets.token_hex(32)
        self.url = f"http://127.0.0.1:{port}"
        # Supply the child's home as part of a fresh environment. Real user
        # settings, provider keys, git config, shell hooks and proxies stay out.
        self.env = {
            "HOME": str(home), "PATH": f"{agent_bin}:{os.defpath}", "TMPDIR": str(tmp),
            "LANG": "C.UTF-8",
            "GIT_CONFIG_NOSYSTEM": "1", "GIT_TERMINAL_PROMPT": "0",
            "CODEG_DATA_DIR": str(self.root / "data"),
            "CODEG_HOST": "127.0.0.1", "CODEG_PORT": str(port),
            "CODEG_TOKEN": self.token, "CODEG_MCP_BIN": str(mcp),
            "CODEG_STATIC_DIR": str(root / "web"),
            "CODEG_BRIDGE_PORTS": "off",
        }
        self.log = self.root / "server.log"
        self.process = None

    def start(self):
        with self.log.open("ab") as log:
            self.process = subprocess.Popen(
                [self.binary], cwd=self.root, env=self.env, start_new_session=True,
                stdin=subprocess.DEVNULL, stdout=log, stderr=log,
            )

        def ready():
            require(self.process.poll() is None, f"{self.root.name} server exited")
            try:
                return self.post("health")
            except (URLError, TimeoutError):
                return None

        until(f"{self.root.name} server health", ready, timeout=45)

    def stop(self):
        if self.process is None:
            return
        try:
            os.killpg(self.process.pid, signal.SIGTERM)
        except ProcessLookupError:
            pass
        try:
            self.process.wait(timeout=3)
        except subprocess.TimeoutExpired:
            os.killpg(self.process.pid, signal.SIGKILL)
            self.process.wait(timeout=3)
        self.process = None

    def post(self, endpoint, body=None, status=200, authorized=True):
        headers = {"Content-Type": "application/json"}
        if authorized:
            headers["Authorization"] = f"Bearer {self.token}"
        request = Request(f"{self.url}/api/{endpoint}", json.dumps(body or {}).encode(), headers)
        try:
            with HTTP.open(request, timeout=12) as response:
                require(response.status == status, f"{endpoint}: expected HTTP {status}")
                return json.load(response)
        except HTTPError as error:
            with error:
                if error.code != status:
                    raise AssertionError(
                        f"{endpoint}: expected HTTP {status}, got {error.code} {error.read()!r}"
                    ) from error
                return error.code

    def register_agent(self):
        self.post("acp_save_custom_agent", {"params": {
            "registryId": AGENT, "name": AGENT, "distributionKind": "npx",
            "spec": {"npx": {"package": AGENT, "cmd": AGENT,
                             "args": [self.root.name, str(self.root)]}},
        }})

    def agent_records(self, name):
        errors = records(self.root / "agent-errors.jsonl")
        require(not errors, f"{self.root.name} ACP fixture failed: {errors}")
        return records(self.root / f"{name}.jsonl")

    def peer_command(self, *args, token=None):
        result = subprocess.run(
            [self.binary, "assistant-peer", *args], cwd=self.root, env=self.env,
            input=token or "", capture_output=True, text=True, timeout=20, check=False,
        )
        require(result.returncode == 0, f"assistant-peer {args[0]}: {result.stderr.strip()}")
        if token:
            require(token not in result.stdout, "assistant-peer printed the saved token")
        return json.loads(result.stdout)


def acceptance(root, binary, mcp):
    web = root / "web"
    web.mkdir()
    (web / "index.html").write_text("Acceptance fixture\n")
    agent_bin = root / "bin"
    agent_bin.mkdir()
    launcher = agent_bin / AGENT
    python = shlex.quote(sys.executable)
    script = shlex.quote(str(Path(__file__).resolve()))
    launcher.write_text(f'#!/bin/sh\nexec {python} {script} --mock-agent "$@"\n')
    launcher.chmod(0o700)
    with socket.socket() as left, socket.socket() as right:
        for listener in (left, right):
            listener.bind(("127.0.0.1", 0))
        owner = Server(root, "owner", binary, mcp, agent_bin, left.getsockname()[1])
        peer = Server(root, "peer", binary, mcp, agent_bin, right.getsockname()[1])

    with ExitStack() as cleanup:
        try:
            for server in (owner, peer):
                cleanup.callback(server.stop)
                server.start()
                server.register_agent()
            scenario(owner, peer)
        except Exception:
            for server in (owner, peer):
                if not server.log.exists():
                    continue
                print(f"--- {server.root.name} diagnostics ---", file=sys.stderr)
                for error in records(server.root / "agent-errors.jsonl"):
                    print(error, file=sys.stderr)
                for line in server.log.read_text(errors="replace").splitlines()[-30:]:
                    print(line.replace(owner.token, "[token]").replace(peer.token, "[token]"),
                          file=sys.stderr)
            raise


def scenario(owner, peer):
    project = peer.root / PROJECT
    project.mkdir()
    fixture = "fixture " + secrets.token_hex(12)
    (project / "fixture.txt").write_text(fixture + "\n")
    for args in (("init", "-b", "main"), ("add", "fixture.txt"),
                 ("-c", "user.name=Fixture", "-c", "user.email=test@example.invalid",
                  "commit", "-m", "Seed test project")):
        subprocess.run(["git", "-C", project, *args], env=peer.env, check=True,
                       stdout=subprocess.DEVNULL, timeout=12)

    folder_id = peer.post("open_folder", {"path": str(project)})["id"]
    peer.post("work_task_settings_set", {
        "folderId": folder_id, "settings": {"default_agent_type": f"custom:{AGENT}"},
    })
    peer.post("personal_agent_peer_projects", status=401, authorized=False)
    catalog = peer.post("personal_agent_peer_projects")
    instance_id = catalog["instanceId"]
    require(owner.post("personal_agent_peer_projects")["instanceId"] != instance_id,
            "Owner and peer must use different databases")
    saved = owner.peer_command("add", "Fixture peer", peer.url, token=peer.token + "\n")
    require(owner.peer_command("list") == [saved], "Peer registration did not persist")

    owner.post("personal_agent_save", {"draft": {
        "name": "Fixture assistant", "locale": "en",
        "agent_config": {"agent_type": f"custom:{AGENT}", "label_snapshot": {"agent": AGENT}},
        "work": {"kind": "same_as_brain"},
    }})
    owner.post("personal_agent_settings_patch", {
        "changes": [{"key": "prefs.confirm_dispatch", "value": "always"}],
    })
    owner.post("personal_agent_file_save", {"name": "USER.md", "content": OWNER_PROFILE})
    owner.post("personal_agent_send", {"text": DISPATCH})
    [dispatch] = until("primary assistant tool responses", lambda: owner.agent_records("dispatch"))
    first, replay, conflict = (dispatch[key] for key in ("first", "replay", "conflict"))
    notice_id = first["data"]["notice_id"]
    require(first["ok"] and first["data"]["state"] == "awaiting_owner", first)
    require(replay["ok"] and replay["data"] == {**first["data"], "earlier": True}, replay)
    require(not conflict["ok"], "Reusing the owner's key with a different prompt was accepted")
    require(dispatch["args"]["host_id"] == saved["id"]
            and dispatch["args"]["instance_id"] == instance_id
            and dispatch["args"]["project_id"] == folder_id, dispatch["args"])
    proposals = [row for row in owner.post("personal_agent_timeline", {"limit": 100})["rows"]
                 if (row.get("data") or {}).get("action") == "workspace_task"]
    require(len(proposals) == 1 and proposals[0]["data"]["state"] == "open", proposals)
    display = proposals[0]["data"]["display"]
    require(display["prompt"] == PROMPT and saved["name"] in display["project"],
            "Approval did not show the destination and exact outgoing instructions")
    require((owner.root / "profile-loaded").exists(), "The assistant did not read its owner profile")
    require(not peer.post("work_task_list", {"folderId": folder_id}),
            "Peer has a task before owner approval")

    approval = owner.post("personal_agent_notice_act", {"noticeId": notice_id, "action": "accept"})
    require(approval["data"]["state"] == "acted", approval)
    operation_id = approval["data"]["result"]["operation_id"]
    require(uuid.UUID(operation_id).version == 4, "Owner did not issue a UUIDv4")
    identity = {"instanceId": instance_id, "operationId": operation_id}
    submit = {**identity, "folderId": folder_id, "title": TITLE, "prompt": PROMPT}

    def running():
        tasks = peer.post("work_task_list", {"folderId": folder_id})
        require(all(task["status"] not in {"failed", "canceled"} for task in tasks), tasks)
        if peer.agent_records("runs"):
            return peer.post("personal_agent_peer_status", identity)
        return None

    receipt = until("peer task to execute", running)
    task_id = receipt["taskId"]
    require(receipt["status"] == "running", receipt)
    require(peer.post("personal_agent_peer_submit", submit) == receipt, "Peer replay changed receipt")
    peer.post("personal_agent_peer_submit", {**submit, "title": TITLE + " changed"}, status=409)
    other_instance = owner.post("personal_agent_peer_projects")["instanceId"]
    peer.post("personal_agent_peer_status", {**identity, "instanceId": other_instance}, status=409)
    peer.post("personal_agent_peer_submit", {**submit, "instanceId": other_instance}, status=409)

    # The owner cannot observe the result until it resumes polling its outbox.
    owner.stop()
    (peer.root / "finish").touch()
    expected = "Read from peer checkout: " + fixture

    def reviewed():
        peer.agent_records("runs")
        snapshot = peer.post("personal_agent_peer_status", identity)
        if snapshot["status"] in {"failed", "canceled", "done", "review"}:
            require(snapshot["status"] == "review" and snapshot["result"] == expected, snapshot)
            return snapshot
        return None

    completed = until("peer task engine to settle the ACP result", reviewed)
    peer.stop()
    peer.start()
    require(peer.post("personal_agent_peer_projects")["instanceId"] == instance_id,
            "Peer database identity changed after restart")
    require(peer.post("personal_agent_peer_submit", submit) == completed,
            "Peer lost its receipt or result across restart")

    owner.start()
    require(any(f["name"] == "USER.md" and f["content"].strip() == OWNER_PROFILE
                for f in owner.post("personal_agent_files")), "Owner memory was lost across restart")

    def result_card():
        rows = owner.post("personal_agent_timeline", {"limit": 100})["rows"]
        matching = [r for r in rows if ((r.get("data") or {}).get("remote_work") or {})
                    .get("operationId") == operation_id]
        require(len(matching) < 2, "The origin has duplicate result rows")
        return matching[0] if matching else None

    row = until("the result on the original assistant timeline", result_card)
    data = row["data"]
    remote = data["remote_work"]
    require(row["kind"] == "result" and row["event_id"] is not None, row)
    require(data["title"] == TITLE and data["state"] == "review" and data["gist"] == expected
            and data["excerpt"] == expected and remote["result"] == expected
            and remote["status"] == "review" and remote["taskId"] == task_id
            and remote["folderId"] == folder_id and remote["hostId"] == saved["id"]
            and remote["hostName"] == saved["name"]
            and remote["instanceId"] == instance_id, remote)
    owner.post("personal_agent_send", {"text": f"shared-assistant-e2e: status {operation_id}"})
    [status] = until("primary assistant workspace_task_status response",
                     lambda: owner.agent_records("status"))
    require(status["ok"] and status["data"]["operation_id"] == operation_id
            and status["data"]["task_id"] == task_id and status["data"]["result"] == expected
            and status["data"]["host_name"] == saved["name"] and status["data"]["finished"], status)
    [task] = peer.post("work_task_list", {"folderId": folder_id})
    require(task["id"] == task_id and task["run_seq"] == 1 and task["status"] == "review", task)
    require(len(peer.agent_records("runs")) == 1, "Peer executed a replay")
    require(result_card()["id"] == row["id"], "Original result row changed")
    require(not owner.post("work_task_list"), "The owner created a local work task")
    print("PASS: approved once, executed once on the peer, and delivered once after restart.")


def main():
    if sys.argv[1:2] == ["--mock-agent"]:
        mock_agent(sys.argv[2], Path(sys.argv[3]))
        return
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--server", type=Path, required=True)
    parser.add_argument("--mcp", type=Path, required=True)
    args = parser.parse_args()
    for binary in (args.server, args.mcp):
        if not binary.is_file() or not os.access(binary, os.X_OK):
            parser.error(f"Prebuilt executable unavailable: {binary}")

    def interrupt(_signal, _frame):
        raise KeyboardInterrupt

    signal.signal(signal.SIGTERM, interrupt)
    # The short root also fits the platform's Unix socket path limit when the
    # invoking shell uses Codeg's own per-session scratch directory.
    with tempfile.TemporaryDirectory(dir="/tmp", prefix="codeg-peer-e2e-") as temp:
        acceptance(Path(temp).resolve(), args.server.resolve(), args.mcp.resolve())


if __name__ == "__main__":
    main()
