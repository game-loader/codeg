import userEvent from "@testing-library/user-event"
import { useEffect, useMemo, useState, type ReactNode } from "react"
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createPortal } from "react-dom"
import { MultiHostWorkspace, type RuntimeChrome } from "./multi-host-workspace"
import { openPersonalAgentPage } from "@/lib/personal-agent-open"
import { ASSISTANT_LAST_VIEW_KEY } from "./shared-assistant-home"
import { ConversationDetailPanel } from "@/components/conversations/conversation-detail-panel"
import { useBackendClient } from "@/contexts/backend-client-context"
import { useBackendStores } from "@/contexts/backend-stores-context"
import { useWorkspaceRuntimeVisibility } from "@/contexts/workspace-runtime-visibility-context"
import { useRemoteConnection } from "@/contexts/remote-connection-context"
import type { BackendRuntime, RuntimeView } from "@/lib/backend/runtime"
import type { WindowResourceRef } from "@/lib/backend/window-layout"
import type { BackendKey } from "@/lib/backend/types"
import type { RemoteTransportConfig } from "@/lib/transport"
import type { FolderDetail, RemoteWorkspaceConnection } from "@/lib/types"
import type { WorkbenchRouteId } from "@/contexts/workbench-route-context"
import {
  emptyWindowLayout,
  readWindowLayout,
  saveWindowLayout,
} from "@/lib/backend/window-layout"
import { readWindowTabs, saveWindowTabs } from "@/lib/backend/runtime"
import messages from "@/i18n/messages/en.json"

const mocks = vi.hoisted(() => ({
  shell: {
    call: vi.fn(),
    subscribe: vi.fn().mockResolvedValue(() => {}),
    isDesktop: () => true,
  },
  remotes: new Map<
    number,
    {
      call: ReturnType<typeof vi.fn>
      destroy: ReturnType<typeof vi.fn>
      config: RemoteTransportConfig
    }
  >(),
  list: vi.fn(),
  unmount: vi.fn(),
  runtimes: new Map<BackendKey, BackendRuntime>(),
  worktreeDialog: vi.fn(),
}))
vi.mock("next-intl", async (original) => ({
  ...(await original<typeof import("next-intl")>()),
  useTranslations: (namespace: string) => (key: string) => {
    let value: unknown = messages
    for (const part of `${namespace}.${key}`.split("."))
      value = (value as Record<string, unknown>)?.[part]
    return typeof value === "string" ? value : key
  },
}))
vi.mock("@/lib/transport", async (original) => ({
  ...(await original<typeof import("@/lib/transport")>()),
  getShellTransport: () => mocks.shell,
}))
vi.mock("@/lib/transport/remote-desktop-transport", () => ({
  RemoteDesktopTransport: class {
    call = vi.fn().mockResolvedValue({ id: 1 })
    subscribe = vi.fn().mockResolvedValue(() => {})
    destroy = vi.fn()
    isDesktop = () => true
    constructor(readonly config: RemoteTransportConfig) {
      mocks.remotes.set(config.id, this)
    }
  },
}))
vi.mock("@/lib/remote-workspace", () => ({
  listRemoteWorkspaceConnections: mocks.list,
}))
vi.mock("@/components/layout/window-controls", () => ({
  WindowControls: () => <button>Window controls</button>,
}))
vi.mock("@/components/ui/app-toaster", () => ({
  AppToaster: () => <div data-testid="toaster" />,
}))
vi.mock("@/components/layout/remote-workspace-manage-dialog", () => ({
  RemoteWorkspaceManageDialog: () => null,
}))
vi.mock("@/components/layout/workspace-folder-dialog", () => ({
  WorkspaceFolderDialog: ({
    renderMachinePicker,
  }: {
    renderMachinePicker?: (options: { disabled: boolean }) => ReactNode
  }) => (
    <>
      {renderMachinePicker?.({ disabled: false })}
      <FolderPicker />
    </>
  ),
}))
vi.mock("@/components/layout/clone-dialog", () => ({
  CloneDialog: ({
    renderMachinePicker,
  }: {
    renderMachinePicker?: (options: { disabled: boolean }) => ReactNode
  }) => (
    <>
      {renderMachinePicker?.({ disabled: false })}
      <ClonePicker />
    </>
  ),
}))
vi.mock("@/contexts/git-credential-context", () => ({
  GitCredentialProvider: ({ children }: { children: ReactNode }) => children,
}))
vi.mock("./host-worktree-dialog", () => ({
  HostWorktreeDialog: (props: unknown) => {
    mocks.worktreeDialog(props)
    return null
  },
}))
vi.mock("@/contexts/acp-connections-context", () => ({
  useAcpActions: () => ({ disconnectIfIdle: vi.fn() }),
  useAcpEvent: () => {},
}))
vi.mock("@/contexts/task-context", () => ({
  useTaskContext: () => ({ addTask: vi.fn(), updateTask: vi.fn() }),
}))

function projectFor(aside: HTMLElement, key: BackendKey) {
  return [
    ...aside.querySelectorAll<HTMLElement>("section[data-project-key]"),
  ].find((project) =>
    [...project.querySelectorAll<HTMLOptionElement>("option")].some((option) =>
      option.value.includes(key)
    )
  )!
}
function chooseLocation(project: HTMLElement, key: BackendKey, path: string) {
  const select = within(project).getByRole("combobox", {
    name: messages.MultiHost.executionLocation,
  })
  const option = [...select.querySelectorAll("option")].find(
    (option) => option.value.includes(key) && option.value.includes(path)
  )!
  fireEvent.change(select, { target: { value: option.value } })
}
async function locationAction(
  project: HTMLElement,
  key: BackendKey,
  path: string,
  action: string
) {
  chooseLocation(project, key, path)
  await userEvent.click(
    within(project).getByRole("button", {
      name: messages.MultiHost.locationActions,
    })
  )
  await userEvent.click(screen.getByRole("menuitem", { name: action }))
}
async function openLocation(
  project: HTMLElement,
  key: BackendKey,
  path: string
) {
  await locationAction(project, key, path, messages.MultiHost.openFolder)
}

function connection(id: number): RemoteWorkspaceConnection {
  return {
    id,
    name: id === 1 ? "Machine A" : "Machine B",
    base_url: `http://machine-${id}:3080`,
    token: "private-token",
    headers: [],
    sort_order: id,
    created_at: "",
    updated_at: "",
    config_revision: `revision-${id}`,
  }
}
function folder(name: string): FolderDetail {
  return {
    id: 1,
    name,
    path: "/same/repo",
    kind: "regular",
    git_branch: "main",
    parent_id: null,
    group_id: null,
    alias: null,
    default_agent_type: null,
    color: "gray",
    last_opened_at: "",
    sort_order: 0,
  }
}
function FolderPicker() {
  const client = useBackendClient()
  return (
    <button
      onClick={() => {
        void client.api.openFolder("/remote/new-repo")
      }}
    >
      Pick on {client.key}
    </button>
  )
}

function ClonePicker() {
  const client = useBackendClient()
  return (
    <button
      onClick={() => {
        void client.api.cloneRepository(
          "https://example.com/o/r.git",
          "/remote/r"
        )
      }}
    >
      Clone on {client.key}
    </button>
  )
}

/** "Add project" is a menu of opening a folder and cloning from Git. */
async function addProject(choice: "openProjectFolder" | "cloneProject") {
  const user = userEvent.setup({ pointerEventsCheck: 0 })
  await user.click(screen.getByRole("button", { name: "Add project" }))
  await user.click(
    screen.getByRole("menuitem", { name: messages.MultiHost[choice] })
  )
}

function Probe({
  runtime,
  chrome,
}: {
  runtime: BackendRuntime
  chrome?: RuntimeChrome
}) {
  const client = useBackendClient()
  const stores = useBackendStores()
  const visibility = useWorkspaceRuntimeVisibility()
  const remote = useRemoteConnection()
  const [routeId, navigate] = useState<WorkbenchRouteId>("conversations")
  const [openedPage, setOpenedPage] = useState<string>()
  useEffect(() => {
    if (!chrome?.assistantRequest) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- model the runtime bridge handling a shell request
    setOpenedPage(chrome.assistantRequest.page)
    navigate("personalAgent")
    chrome.activate()
  }, [chrome])
  const [selected, select] = useState<WindowResourceRef>({
    backendKey: client.key,
    kind: "conversation",
    id: "conversation-1",
    folderId: 1,
  })
  const [files, setFiles] = useState(true)
  const view = useMemo<RuntimeView>(
    () => ({
      assistantAvailability: "supported",
      hydrated: true,
      tabs: [
        {
          ref: {
            backendKey: client.key,
            kind: "conversation",
            id: "conversation-1",
            folderId: 1,
          },
          title: "Same conversation",
          machineName: client.name,
        },
        ...(files
          ? [
              {
                ref: {
                  backendKey: client.key,
                  kind: "file" as const,
                  id: "file:/same/file.ts",
                  path: "/same/file.ts",
                },
                title: "file.ts",
                machineName: client.name,
              },
            ]
          : []),
      ],
      selected,
      routeId,
      sidebarOpen: false,
      terminalOpen: false,
      auxOpen: false,
      select: (ref) => {
        select(ref)
        navigate("conversations")
      },
      close: (ref) => {
        if (ref.kind === "file") setFiles(false)
      },
      restoreFile: async () => {
        setFiles(true)
      },
      navigate,
      search: () => {},
      toggleSidebar: () => {},
      toggleTerminal: () => {},
      toggleAux: () => {},
    }),
    [client, selected, routeId, files]
  )
  useEffect(() => {
    runtime.publishView(view)
  }, [runtime, view])
  useEffect(() => {
    mocks.runtimes.set(client.key, runtime)
    const root = folder(client.name)
    const child = {
      ...root,
      id: 2,
      parent_id: 1,
      path: "/same/worktree",
      name: "worktree",
      git_branch: "feature",
    }
    const session = {
      id: 1,
      folder_id: 1,
      title: "Existing root",
      title_locked: false,
      agent_type: "codex" as const,
      status: "completed",
      kind: "regular" as const,
      model: null,
      git_branch: null,
      external_id: null,
      message_count: 1,
      child_count: 0,
      created_at: "",
      updated_at: "",
      pinned_at: "2026-01-01",
    }
    stores.workspace.setState({
      allFolders: [root, child],
      folders: [root, child],
      foldersLoading: false,
      conversations: [
        session,
        {
          ...session,
          id: 2,
          folder_id: 2,
          title: "Existing worktree",
          pinned_at: null,
        },
      ],
    })
    return () => {
      mocks.unmount(client.key)
    }
  }, [client, stores, runtime])
  return (
    <div
      data-testid={`probe-${client.key}`}
      data-visible={visibility.visible}
      data-focused={visibility.focused}
      data-assistant-page={openedPage}
    >
      <span>
        {client.key} · {remote?.connection?.id ?? "local"} · {routeId}
      </span>
      <button
        onClick={() => {
          void client.transport.call("acp_prompt", {
            connectionId: "same",
            text: client.key,
          })
        }}
      >
        Send {client.key}
      </button>
      <button
        onClick={() => {
          void client.api.acpRespondPermission("same", "same", "allow")
        }}
      >
        Approve {client.key}
      </button>
    </div>
  )
}

beforeEach(() => {
  localStorage.clear()
  mocks.remotes.clear()
  mocks.runtimes.clear()
  mocks.worktreeDialog.mockClear()
  mocks.unmount.mockClear()
  mocks.shell.call.mockClear()
  mocks.list.mockResolvedValue([connection(1), connection(2)])
})
afterEach(() => vi.clearAllMocks())

function hostNode(key: BackendKey) {
  return document.querySelector(
    `section[data-backend-key="${key}"]`
  )! as HTMLElement
}
async function mount() {
  const result = render(
    <MultiHostWorkspace
      renderWorkspace={(runtime, chrome) => (
        <>
          <Probe runtime={runtime} chrome={chrome} />
          {chrome?.assistantsHost &&
            createPortal(
              <span>{runtime.client.key} roster</span>,
              chrome.assistantsHost
            )}
        </>
      )}
    />
  )
  await screen.findByTestId("probe-remote:2")
  await waitFor(() => expect(screen.getAllByRole("tab")).toHaveLength(6))
  return result
}

function showMachines() {
  const toggle = screen.queryByRole("button", {
    name: "Machines",
    pressed: false,
  })
  if (toggle) fireEvent.click(toggle)
}

function EmptyConversationPanel({ runtime }: { runtime: BackendRuntime }) {
  useEffect(() => {
    mocks.runtimes.set(runtime.client.key, runtime)
    const { tabs, workspace } = runtime.stores
    tabs.runRecoveryOnce()
    expect(tabs.getState().tabs[0]).toMatchObject({ isChat: true, folderId: 0 })
    tabs.getState().closeTab(tabs.getState().tabs[0].id)
    tabs.runRecoveryOnce()
    expect(tabs.getState().tabs).toHaveLength(0)
    const root = folder(runtime.client.name)
    const child = { ...root, id: 2, parent_id: 1, path: "/same/worktree" }
    workspace.setState({
      allFolders: [root, child],
      folders: [root, child],
      foldersLoading: false,
    })
  }, [runtime])
  return <ConversationDetailPanel />
}

it.each(["Projects", "Machines"])(
  "selects root/worktree context without creating a draft in %s with the real empty panel mounted",
  async (mode) => {
    const view = render(
      <MultiHostWorkspace
        renderWorkspace={(runtime) => (
          <EmptyConversationPanel runtime={runtime} />
        )}
      />
    )
    const aside = document.querySelector("aside")! as HTMLElement
    await waitFor(() => expect(mocks.runtimes.has("remote:2")).toBe(true))
    if (mode === "Machines")
      fireEvent.click(
        within(aside).getByRole("button", { name: "Machines", pressed: false })
      )
    const runtime = mocks.runtimes.get("remote:1")!
    const draft = vi.spyOn(
      runtime.stores.tabs.getState(),
      "openNewConversationTab"
    )
    const rows =
      mode === "Machines"
        ? (aside.querySelector(
            '[data-backend-key="remote:1"][data-runtime-generation]'
          )! as HTMLElement)
        : projectFor(aside, "remote:1")
    if (mode === "Machines")
      fireEvent.click(within(rows).getByTitle("/same/repo"))
    else await openLocation(rows, "remote:1", "/same/repo")
    expect(runtime.stores.workspace.getState().activeFolderId).toBe(1)
    if (mode === "Machines")
      expect(
        within(rows).getByText(messages.MultiHost.rootSessions)
      ).toBeInTheDocument()
    if (mode === "Machines")
      fireEvent.click(within(rows).getByTitle("/same/worktree"))
    else await openLocation(rows, "remote:1", "/same/worktree")
    expect(runtime.stores.workspace.getState().activeFolderId).toBe(2)
    if (mode === "Machines")
      expect(
        within(rows).getByText(messages.MultiHost.worktreeSessions)
      ).toBeInTheDocument()
    expect(runtime.stores.tabs.getState().tabs).toHaveLength(0)
    expect(draft).not.toHaveBeenCalled()
    // The explicit button reaches the same action while the panel stays on
    // its empty render path; tab/composer rendering is outside this regression.
    draft.mockImplementation((folderId) => ({
      tabId: "explicit",
      folderId,
      agentType: "codex",
    }))
    if (mode === "Projects") chooseLocation(rows, "remote:1", "/same/repo")
    fireEvent.click(
      within(rows).getAllByRole("button", {
        name: mode === "Projects" ? "New Session" : "New Session · Machine A",
      })[0]
    )
    expect(draft).toHaveBeenCalledTimes(1)
    expect(draft).toHaveBeenCalledWith(1, "/same/repo")
    view.unmount()
    draft.mockRestore()
  }
)

describe("single-window machine integration", () => {
  it("keeps the home roster mounted across focus and routes a remote entry to it", async () => {
    await mount()
    const roster = screen.getByText("local roster")
    expect(roster.closest("aside")).not.toBeNull()
    fireEvent.click(
      screen.getByRole("tab", { name: "Same conversation Machine B" })
    )
    expect(screen.getByText("local roster")).toBe(roster)
    expect(screen.queryByText("remote:2 roster")).toBeNull()
    await act(() =>
      openPersonalAgentPage("persona", mocks.runtimes.get("remote:2")!.client)
    )
    expect(screen.getByTestId("probe-local")).toHaveAttribute(
      "data-focused",
      "true"
    )
    expect(screen.getByTestId("probe-local")).toHaveAttribute(
      "data-assistant-page",
      "persona"
    )
    expect(screen.getByTestId("probe-remote:2")).not.toHaveAttribute(
      "data-assistant-page"
    )
  })

  it("remembers the remote home and opens it on startup from a different machine", async () => {
    const first = await mount()
    const connect = async () => {
      await act(() =>
        mocks.runtimes.get("remote:2")!.client.transport.call("health")
      )
    }
    await connect()
    fireEvent.change(
      screen.getByRole("combobox", { name: messages.MultiHost.assistantHome }),
      {
        target: { value: "remote:2" },
      }
    )
    expect(screen.getByText("remote:2 roster").closest("aside")).not.toBeNull()
    expect(screen.getByTestId("probe-remote:2")).toHaveAttribute(
      "data-focused",
      "true"
    )
    expect(localStorage.getItem(ASSISTANT_LAST_VIEW_KEY)).toBe("personalAgent")
    first.unmount()
    saveWindowLayout(emptyWindowLayout())
    await mount()
    await connect()
    expect(
      screen.getByRole("combobox", { name: messages.MultiHost.assistantHome })
    ).toHaveValue("remote:2")
    expect(screen.getByTestId("probe-remote:2")).toHaveAttribute(
      "data-focused",
      "true"
    )
    expect(screen.getByTestId("probe-remote:2")).toHaveAttribute(
      "data-assistant-page",
      "assistants"
    )
  })

  it("keeps the selected home while offline, unsupported, or deleted", async () => {
    await mount()
    fireEvent.change(
      screen.getByRole("combobox", { name: messages.MultiHost.assistantHome }),
      {
        target: { value: "remote:2" },
      }
    )
    fireEvent.click(
      screen.getByRole("tab", {
        name: `Same conversation ${messages.MultiHost.local}`,
      })
    )
    act(() => mocks.remotes.get(2)!.config.onDisconnected?.())
    const open = screen.getByRole("button", {
      name: messages.MultiHost.assistantOpen,
    })
    fireEvent.click(open)
    expect(screen.getByText(/is offline/)).toBeVisible()
    expect(screen.getByTestId("probe-local")).toHaveAttribute(
      "data-focused",
      "true"
    )
    expect(screen.getByTestId("probe-local")).not.toHaveAttribute(
      "data-assistant-page"
    )
    expect(screen.queryByText("remote:2 roster")).toBeNull()
    expect(screen.queryByText("local roster")).toBeNull()

    const runtime = mocks.runtimes.get("remote:2")!
    await act(async () => {
      runtime.publishView({
        ...runtime.getSnapshot()!,
        assistantAvailability: "unsupported",
      })
      await runtime.client.transport.call("health")
    })
    expect(screen.getByText(/version that supports assistants/)).toBeVisible()
    expect(screen.getByTestId("probe-local")).toHaveAttribute(
      "data-focused",
      "true"
    )

    mocks.list.mockResolvedValue([connection(1)])
    await act(async () => window.dispatchEvent(new Event("focus")))
    expect(screen.getByText(/was removed or changed/)).toBeVisible()
    expect(screen.queryByText("local roster")).toBeNull()
  })

  it("shows live attention only on the owner of a duplicated conversation id", async () => {
    await mount()
    const runtime = mocks.runtimes.get("remote:1")!
    const view = runtime.getSnapshot()!
    act(() => {
      runtime.publishView({
        ...view,
        attention: new Map([[1, "question"]]),
        tabs: view.tabs.map((tab) =>
          tab.ref.kind === "conversation"
            ? { ...tab, awaiting: "question" }
            : tab
        ),
      })
    })
    const selector = '[data-attention="question"]'
    expect(
      screen
        .getByRole("tab", { name: "Same conversation Machine A" })
        .querySelector(selector)
    ).not.toBeNull()
    expect(
      screen
        .getByRole("tab", { name: "Same conversation Machine B" })
        .querySelector(selector)
    ).toBeNull()
    const rows = (owner: BackendKey) => [
      ...document.querySelectorAll(`[data-session-owner="${owner}"]`),
    ]
    expect(rows("remote:1").some((row) => row.querySelector(selector))).toBe(
      true
    )
    expect(rows("remote:2").some((row) => row.querySelector(selector))).toBe(
      false
    )
    act(() => {
      runtime.publishView(view)
    })
    expect(document.querySelector(selector)).toBeNull()
  })

  it("retains all provider trees through machine selection, both splits and collapse", async () => {
    const result = await mount()
    showMachines()
    const a = screen.getByTestId("probe-remote:1")
    const b = screen.getByTestId("probe-remote:2")
    fireEvent.click(
      within(hostNode("remote:1")).getAllByRole("button", {
        name: "Machine A",
      })[1]
    )
    expect(a).toHaveAttribute("data-visible", "true")
    expect(b).toHaveAttribute("data-visible", "false")
    expect(b.closest("[data-runtime-generation]")).toHaveAttribute("inert")
    fireEvent.click(screen.getByRole("button", { name: "Side by side" }))
    expect(screen.queryByLabelText("Second machine")).toBeNull()
    fireEvent.pointerDown(screen.getByTestId("probe-local"))
    fireEvent.click(
      screen.getByRole("tab", { name: "Same conversation Machine B" })
    )
    expect(a).toHaveAttribute("data-visible", "true")
    expect(b).toHaveAttribute("data-visible", "true")
    fireEvent.click(screen.getByRole("button", { name: "Top and bottom" }))
    expect(screen.getByRole("separator")).toHaveAttribute(
      "aria-orientation",
      "horizontal"
    )
    fireEvent.click(screen.getByRole("button", { name: "Single view" }))
    expect(screen.getByTestId("probe-remote:1")).toBe(a)
    expect(screen.getByTestId("probe-remote:2")).toBe(b)
    expect(mocks.unmount).not.toHaveBeenCalled()
    expect(mocks.remotes.get(1)?.destroy).not.toHaveBeenCalled()
    expect(mocks.remotes.get(2)?.destroy).not.toHaveBeenCalled()
    expect(
      screen.getAllByRole("button", { name: "Window controls" })
    ).toHaveLength(1)
    expect(screen.getAllByTestId("toaster")).toHaveLength(1)
    result.unmount()
    expect(mocks.remotes.get(1)?.destroy).toHaveBeenCalledOnce()
    expect(mocks.remotes.get(2)?.destroy).toHaveBeenCalledOnce()
  })

  it("routes duplicate-ID sends and approvals independently and keeps B alive after A fails", async () => {
    await mount()
    showMachines()
    fireEvent.click(
      within(hostNode("remote:1")).getAllByRole("button", {
        name: "Machine A",
      })[1]
    )
    fireEvent.click(screen.getByRole("button", { name: "Side by side" }))
    fireEvent.pointerDown(screen.getByTestId("probe-local"))
    fireEvent.click(
      screen.getByRole("tab", { name: "Same conversation Machine B" })
    )
    fireEvent.click(screen.getByRole("button", { name: "Send remote:1" }))
    fireEvent.click(screen.getByRole("button", { name: "Send remote:2" }))
    fireEvent.click(screen.getByRole("button", { name: "Approve remote:1" }))
    fireEvent.click(screen.getByRole("button", { name: "Approve remote:2" }))
    await waitFor(() =>
      expect(
        mocks.remotes
          .get(2)
          ?.call.mock.calls.filter(
            ([command]) => command !== "list_repository_project_identities"
          )
      ).toHaveLength(2)
    )
    expect(mocks.remotes.get(1)?.call).toHaveBeenCalledWith(
      "acp_prompt",
      { connectionId: "same", text: "remote:1" },
      undefined
    )
    expect(mocks.remotes.get(2)?.call).toHaveBeenCalledWith(
      "acp_prompt",
      { connectionId: "same", text: "remote:2" },
      undefined
    )
    act(() => {
      mocks.remotes.get(1)!.config.onUnauthorized?.()
    })
    expect(hostNode("remote:1")).toHaveTextContent("Authentication required")
    expect(hostNode("remote:2")).toHaveTextContent("Connected")
    fireEvent.click(screen.getByRole("button", { name: "Send remote:2" }))
    await waitFor(() =>
      expect(
        mocks.remotes
          .get(2)
          ?.call.mock.calls.filter(
            ([command]) => command !== "list_repository_project_identities"
          )
      ).toHaveLength(3)
    )
    expect(mocks.unmount).not.toHaveBeenCalled()
  })

  it("selects actual machine tabs, closes files without reopening them and binds the repository picker", async () => {
    await mount()
    showMachines()
    const tablist = screen.getByRole("tablist")
    fireEvent.click(
      within(tablist).getByRole("tab", { name: "file.ts Machine A" })
    )
    expect(screen.getByTestId("probe-remote:1")).toHaveAttribute(
      "data-visible",
      "true"
    )
    const selectedTab = within(tablist).getByRole("tab", {
      name: "file.ts Machine A",
    })
    expect(selectedTab).toHaveAttribute("aria-selected", "true")
    fireEvent.click(
      within(selectedTab.parentElement!).getByRole("button", {
        name: "Close · file.ts",
      })
    )
    await waitFor(() =>
      expect(
        within(tablist).queryByRole("tab", { name: "file.ts Machine A" })
      ).toBeNull()
    )
    fireEvent.click(
      within(tablist).getByRole("tab", { name: "file.ts Machine B" })
    )
    expect(screen.getByTestId("probe-remote:2")).toHaveAttribute(
      "data-visible",
      "true"
    )
    fireEvent.click(
      within(hostNode("remote:1")).getByRole("button", {
        name: "Open repository",
      })
    )
    fireEvent.click(screen.getByRole("button", { name: "Pick on remote:1" }))
    await waitFor(() =>
      expect(mocks.remotes.get(1)?.call).toHaveBeenCalledWith(
        "open_folder",
        { path: "/remote/new-repo" },
        undefined
      )
    )
    expect(mocks.remotes.get(2)?.call).not.toHaveBeenCalledWith(
      "open_folder",
      expect.anything(),
      undefined
    )
  })

  it("adds a project on the focused machine and lets the dialog move it to another one", async () => {
    await mount()
    await addProject("openProjectFolder")
    const machine = screen.getByRole("combobox", { name: "Machine" })
    expect(machine).toHaveValue("local")
    fireEvent.change(machine, { target: { value: "remote:2" } })
    expect(screen.getByRole("combobox", { name: "Machine" })).toHaveValue(
      "remote:2"
    )
    fireEvent.click(screen.getByRole("button", { name: "Pick on remote:2" }))
    await waitFor(() =>
      expect(mocks.remotes.get(2)?.call).toHaveBeenCalledWith(
        "open_folder",
        { path: "/remote/new-repo" },
        undefined
      )
    )
    expect(mocks.remotes.get(1)?.call).not.toHaveBeenCalledWith(
      "open_folder",
      expect.anything(),
      undefined
    )
    expect(mocks.shell.call).not.toHaveBeenCalledWith(
      "open_folder",
      expect.anything()
    )
  })

  it("clones a project on the picked machine only", async () => {
    await mount()
    await addProject("cloneProject")
    const machine = screen.getByRole("combobox", { name: "Machine" })
    expect(machine).toHaveValue("local")
    fireEvent.change(machine, { target: { value: "remote:2" } })
    fireEvent.click(screen.getByRole("button", { name: "Clone on remote:2" }))
    await waitFor(() =>
      expect(mocks.remotes.get(2)?.call).toHaveBeenCalledWith(
        "clone_repository",
        {
          url: "https://example.com/o/r.git",
          targetDir: "/remote/r",
          credentials: null,
        },
        undefined
      )
    )
    expect(mocks.remotes.get(1)?.call).not.toHaveBeenCalledWith(
      "clone_repository",
      expect.anything(),
      undefined
    )
    expect(mocks.shell.call).not.toHaveBeenCalledWith(
      "clone_repository",
      expect.anything()
    )
  })

  it("defaults a new project to the focused remote only while it is usable", async () => {
    await mount()
    showMachines()
    fireEvent.click(
      within(hostNode("remote:1")).getAllByRole("button", {
        name: "Machine A",
      })[1]
    )
    // Focused but never answered yet: still connecting, so this machine.
    expect(hostNode("remote:1")).toHaveTextContent("Connecting")
    await addProject("openProjectFolder")
    expect(screen.getByRole("combobox", { name: "Machine" })).toHaveValue(
      "local"
    )
    // A machine is usable once it has answered a request.
    fireEvent.click(screen.getByRole("button", { name: "Send remote:1" }))
    await waitFor(() =>
      expect(hostNode("remote:1")).toHaveTextContent("Connected")
    )
    await addProject("openProjectFolder")
    expect(screen.getByRole("combobox", { name: "Machine" })).toHaveValue(
      "remote:1"
    )
    expect(
      screen.getByRole("button", { name: "Pick on remote:1" })
    ).toBeInTheDocument()

    act(() => {
      mocks.remotes.get(1)!.config.onUnauthorized?.()
    })
    await addProject("openProjectFolder")
    const machine = screen.getByRole("combobox", { name: "Machine" })
    expect(machine).toHaveValue("local")
    expect(
      within(machine).getByRole("option", {
        name: "Machine A · Authentication required",
      })
    ).toBeInTheDocument()
  })

  it("restores machine positions, selection and cross-machine tab order", async () => {
    const selected: WindowResourceRef = {
      backendKey: "remote:2",
      kind: "file",
      id: "file:/same/file.ts",
      path: "/same/file.ts",
    }
    saveWindowLayout({
      ...emptyWindowLayout("remote:1"),
      secondary: "remote:2",
      split: "vertical",
      selected,
      files: [selected],
      destinations: {
        "remote:1": connection(1).base_url,
        "remote:2": connection(2).base_url,
      },
    })
    saveWindowTabs([
      { ref: selected, title: "file.ts", machineName: "Machine B" },
    ])
    await mount()
    showMachines()
    expect(screen.getByTestId("probe-remote:1")).toHaveAttribute(
      "data-visible",
      "true"
    )
    expect(screen.getByTestId("probe-remote:2")).toHaveAttribute(
      "data-visible",
      "true"
    )
    expect(screen.getByRole("separator")).toHaveAttribute(
      "aria-orientation",
      "horizontal"
    )
    expect(screen.getAllByRole("tab")[0]).toHaveTextContent("Machine B")
    await waitFor(() =>
      expect(
        screen.getByRole("tab", { name: "file.ts Machine B" })
      ).toHaveAttribute("aria-selected", "true")
    )
    fireEvent.click(
      within(document.querySelector("aside")!).getByRole("button", {
        name: messages.Folder.sidebar.tasks,
      })
    )
    expect(screen.getByTestId("probe-remote:2")).toHaveTextContent("tasks")
    expect(screen.getByTestId("probe-remote:1")).toHaveTextContent(
      "conversations"
    )
  })

  it("replaces only a changed generation and clears only the deleted machine's resources", async () => {
    await mount()
    showMachines()
    const beforeB = screen.getByTestId("probe-remote:2")
    const oldA = mocks.remotes.get(1)!
    mocks.list.mockResolvedValue([
      {
        ...connection(1),
        config_revision: "new-revision",
        base_url: "http://new-a:3080",
      },
      connection(2),
    ])
    fireEvent(window, new Event("focus"))
    await waitFor(() => expect(oldA.destroy).toHaveBeenCalledOnce())
    expect(mocks.remotes.get(1)).not.toBe(oldA)
    expect(screen.getByTestId("probe-remote:2")).toBe(beforeB)
    expect(mocks.remotes.get(2)?.destroy).not.toHaveBeenCalled()
    mocks.list.mockResolvedValue([connection(2)])
    fireEvent(window, new Event("focus"))
    await waitFor(() =>
      expect(screen.queryByTestId("probe-remote:1")).toBeNull()
    )
    expect(screen.getByTestId("probe-remote:2")).toBe(beforeB)
    expect(screen.queryByRole("tab", { name: "file.ts Machine A" })).toBeNull()
  })

  it("releases all window subscriptions on pagehide without erasing restoration data", async () => {
    await mount()
    showMachines()
    await waitFor(() => expect(readWindowLayout().files).toHaveLength(3))
    const layout = readWindowLayout()
    const tabs = readWindowTabs()
    expect(tabs).toHaveLength(6)
    fireEvent(window, new Event("pagehide"))
    await waitFor(() =>
      expect(mocks.remotes.get(1)?.destroy).toHaveBeenCalledOnce()
    )
    expect(mocks.remotes.get(2)?.destroy).toHaveBeenCalledOnce()
    expect(readWindowLayout()).toEqual(layout)
    expect(readWindowTabs()).toEqual(tabs)
  })
})

it.each(["Projects", "Machines"])(
  "opens existing root/worktree sessions on captured A after B focus in %s and creates only explicit drafts",
  async (mode) => {
    await mount()
    const aside = document.querySelector("aside")! as HTMLElement
    if (mode === "Machines")
      fireEvent.click(
        within(aside).getByRole("button", { name: "Machines", pressed: false })
      )
    const a = mocks.runtimes.get("remote:1")!,
      b = mocks.runtimes.get("remote:2")!
    const openA = vi.spyOn(a.stores.tabs.getState(), "openTab")
    const openB = vi.spyOn(b.stores.tabs.getState(), "openTab")
    const draftA = vi.spyOn(a.stores.tabs.getState(), "openNewConversationTab")
    const aRows =
      mode === "Machines"
        ? (aside.querySelector(
            '[data-backend-key="remote:1"][data-runtime-generation]'
          )! as HTMLElement)
        : projectFor(aside, "remote:1")
    const bRows =
      mode === "Machines"
        ? (aside.querySelector(
            '[data-backend-key="remote:2"][data-runtime-generation]'
          )! as HTMLElement)
        : projectFor(aside, "remote:2")
    if (mode === "Machines")
      fireEvent.click(within(aRows).getByTitle("/same/repo"))
    else await openLocation(aRows, "remote:1", "/same/repo")
    expect(a.stores.workspace.getState().activeFolderId).toBe(1)
    expect(a.stores.tabs.getState().tabs).toHaveLength(0)
    if (mode === "Machines")
      fireEvent.click(within(bRows).getByTitle("/same/repo"))
    else await openLocation(bRows, "remote:2", "/same/repo")
    expect(screen.getByTestId("probe-remote:2")).toHaveAttribute(
      "data-focused",
      "true"
    )
    if (mode === "Machines")
      expect(within(aRows).queryByText("Existing worktree")).toBeNull()
    else
      expect(within(aRows).getByText("Existing worktree")).toBeInTheDocument()
    fireEvent.click(within(aRows).getByText("Existing root"))
    expect(openA).toHaveBeenCalledWith(1, 1, "codex", false, "Existing root")
    expect(openB).not.toHaveBeenCalled()
    expect(draftA).not.toHaveBeenCalled()
    expect(screen.getByTestId("probe-remote:1")).toHaveAttribute(
      "data-focused",
      "true"
    )
    if (mode === "Machines")
      fireEvent.click(within(aRows).getByTitle("/same/worktree"))
    else await openLocation(aRows, "remote:1", "/same/worktree")
    if (mode === "Machines")
      fireEvent.click(within(bRows).getByTitle("/same/repo"))
    else await openLocation(bRows, "remote:2", "/same/repo")
    fireEvent.click(within(aRows).getByText("Existing worktree"))
    expect(openA).toHaveBeenLastCalledWith(
      2,
      2,
      "codex",
      false,
      "Existing worktree"
    )
    expect(openB).not.toHaveBeenCalled()
    if (mode === "Projects") chooseLocation(aRows, "remote:1", "/same/repo")
    fireEvent.click(
      within(aRows).getByRole("button", {
        name: mode === "Projects" ? "New Session" : "New Session · Machine A",
      })
    )
    expect(draftA).toHaveBeenCalledWith(1, "/same/repo")
    const draft = a.stores.tabs
      .getState()
      .tabs.find((tab) => tab.conversationId === null)!
    if (mode === "Machines")
      fireEvent.click(within(bRows).getByTitle("/same/repo"))
    else await openLocation(bRows, "remote:2", "/same/repo")
    if (mode === "Machines")
      fireEvent.click(
        within(aRows).getByRole("button", {
          name: "Manage worktrees · Machine A",
        })
      )
    else
      await locationAction(aRows, "remote:1", "/same/repo", "Manage worktrees")
    expect(mocks.worktreeDialog).toHaveBeenLastCalledWith(
      expect.objectContaining({
        client: a.client,
        repository: expect.objectContaining({ id: 1, path: "/same/repo" }),
      })
    )
    if (mode === "Machines")
      fireEvent.click(within(aRows).getByTitle("/same/repo"))
    else await openLocation(aRows, "remote:1", "/same/repo")
    const runtimeNode = screen
      .getByTestId("probe-remote:1")
      .closest("[data-runtime-generation]")! as HTMLElement
    expect(
      within(runtimeNode).queryByRole("button", {
        name: messages.Folder.sidebar.title,
      })
    ).toBeNull()
    const aNode = screen.getByTestId("probe-remote:1"),
      bNode = screen.getByTestId("probe-remote:2")
    fireEvent.click(
      within(aside).getByRole("button", {
        name: mode === "Projects" ? "Machines" : "Projects",
        pressed: false,
      })
    )
    expect(screen.getByTestId("probe-remote:1")).toBe(aNode)
    expect(screen.getByTestId("probe-remote:2")).toBe(bNode)
    expect(
      a.stores.tabs.getState().tabs.find((tab) => tab.id === draft.id)
    ).toEqual(draft)
    expect(mocks.unmount).not.toHaveBeenCalled()
  }
)

it("rejects captured worktree-dialog completion after replacing its runtime", async () => {
  await mount()
  const aside = document.querySelector("aside")! as HTMLElement
  const aRows = projectFor(aside, "remote:1")
  await locationAction(aRows, "remote:1", "/same/repo", "Manage worktrees")
  const oldCallback = mocks.worktreeDialog.mock.calls[
    mocks.worktreeDialog.mock.calls.length - 1
  ][0] as {
    onRegistered(folder: FolderDetail): void
    onChanged(): void
  }
  mocks.list.mockResolvedValue([
    { ...connection(1), token: "replacement", config_revision: "new" },
    connection(2),
  ])
  fireEvent(window, new Event("focus"))
  await waitFor(() =>
    expect(mocks.remotes.get(1)!.config.configRevision).toBe("new")
  )
  const replacement = mocks.runtimes.get("remote:1")!
  const upsert = vi.spyOn(
    replacement.stores.workspace.getState(),
    "upsertFolder"
  )
  const fetch = vi.spyOn(
    replacement.stores.workspace.getState(),
    "fetchFolders"
  )
  act(() => {
    oldCallback.onRegistered({ ...folder("stale"), id: 99 })
    oldCallback.onChanged()
  })
  expect(upsert).not.toHaveBeenCalled()
  expect(fetch).not.toHaveBeenCalled()
  expect(replacement.stores.workspace.getState().activeFolderId).toBeNull()
})

it("publishes delayed metadata and conversation-only/loading/error updates without changing folders or view", async () => {
  await mount()
  const a = mocks.runtimes.get("remote:1")!,
    b = mocks.runtimes.get("remote:2")!
  let resolveA!: (entries: unknown[]) => void
  let resolveB!: (entries: unknown[]) => void
  mocks.remotes.get(1)!.call.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveA = resolve
      })
  )
  mocks.remotes.get(2)!.call.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveB = resolve
      })
  )
  let refreshA!: Promise<void>, refreshB!: Promise<void>
  act(() => {
    refreshA = a.projectIdentities.refresh()
    refreshB = b.projectIdentities.refresh()
  })
  const entry = {
    folder_id: 1,
    path: "/same/repo",
    status: "resolved",
    identity: {
      project_key: "github:o/r",
      repository_path: "o/r",
      provider: "github",
      host: "github.com",
      remote_name: "origin",
    },
  }
  await act(async () => {
    resolveA([entry])
    resolveB([entry])
    await Promise.all([refreshA, refreshB])
  })
  const project = document.querySelector(
    'section[data-project-key="github:o/r"]'
  )! as HTMLElement
  expect(project).not.toBeNull()
  expect(project.querySelectorAll("[data-session-key]")).toHaveLength(4)
  expect(within(project).queryByRole("button", { name: /History/ })).toBeNull()
  const identityProbes = mocks.remotes.get(1)!.call.mock.calls.length
  act(() =>
    a.stores.workspace.setState({
      conversations: a.stores.workspace
        .getState()
        .conversations.map((c) =>
          c.id === 1 ? { ...c, title: "Updated history" } : c
        ),
    })
  )
  expect(within(project).getByText("Updated history")).toBeInTheDocument()
  expect(
    project.querySelectorAll('[data-session-owner="remote:2"]')[0]
  ).not.toHaveTextContent("Updated history")
  act(() =>
    a.stores.workspace.setState({
      conversationsLoading: true,
      conversationsError: "Host A history failed",
    })
  )
  expect(
    within(
      project.querySelector('[data-history-owner="remote:1"]')! as HTMLElement
    ).getByRole("status")
  ).toHaveTextContent(messages.MultiHost.historyLoading)
  expect(within(project).getByRole("alert")).toHaveTextContent(
    "Host A history failed"
  )
  expect(within(project).getAllByRole("alert")).toHaveLength(1)
  expect(mocks.remotes.get(1)!.call.mock.calls.length).toBe(identityProbes)
})
