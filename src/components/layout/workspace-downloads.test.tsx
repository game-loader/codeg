import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { NextIntlClientProvider } from "next-intl"
import { afterEach, expect, it, vi } from "vitest"
import messages from "@/i18n/messages/en.json"
import { createBackendApi, type WorkspaceTransferProgress } from "@/lib/api"
import type { Transport } from "@/lib/transport"
import { useWorkspaceDownloads } from "@/lib/workspace-downloads"
import { WorkspaceDownloads } from "./workspace-downloads"

const mocks = vi.hoisted(() => ({
  save: vi.fn(),
  reveal: vi.fn(),
  info: vi.fn(),
}))
vi.mock("@tauri-apps/plugin-dialog", () => ({ save: mocks.save }))
vi.mock("@tauri-apps/plugin-opener", () => ({ revealItemInDir: mocks.reveal }))
vi.mock("sonner", () => ({ toast: { info: mocks.info, error: vi.fn() } }))

function showPanel() {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <WorkspaceDownloads />
    </NextIntlClientProvider>
  )
}

function shell() {
  const listeners = new Set<(event: WorkspaceTransferProgress) => void>()
  const commands: {
    requestId: string
    command: string
    finish: (bytes: number, cancelled?: boolean) => void
    fail: (error: Error) => void
  }[] = []
  const call = vi.fn(async (command: string, args: Record<string, unknown>) => {
    if (command === "remote_cancel_workspace_transfer") return true
    return new Promise((resolve, reject) => {
      const requestId = String(args.requestId)
      commands.push({
        command,
        requestId,
        finish: (bytes, cancelled = false) =>
          resolve({ bytes, cancelled, transferId: requestId }),
        fail: reject,
      })
    })
  })
  const transport = {
    isDesktop: () => true,
    subscribe: async (
      _name: string,
      handler: (event: WorkspaceTransferProgress) => void
    ) => {
      listeners.add(handler)
      return () => listeners.delete(handler)
    },
    call,
  } as unknown as Transport
  const api = createBackendApi({
    transport,
    shellTransport: transport,
    desktop: true,
    remoteConnectionId: 7,
    name: "Studio",
    windowInstanceId: "owner",
  })
  function progress(index: number, patch: Partial<WorkspaceTransferProgress>) {
    act(() => {
      for (const listener of listeners)
        listener({
          connectionId: 7,
          windowInstanceId: "owner",
          direction: "download",
          requestId: commands[index].requestId,
          transferId: "native-" + index,
          loaded: 0,
          total: null,
          state: "running",
          ...patch,
        })
    })
  }
  return { api, commands, call, listeners, progress }
}

afterEach(() => {
  useWorkspaceDownloads.setState({ items: [], unread: null })
  localStorage.clear()
  vi.clearAllMocks()
})

it("keeps a native transfer running while hidden, then reveals the file saved under its chosen name", async () => {
  const { api, commands, progress, listeners } = shell()
  const view = showPanel()
  mocks.save.mockResolvedValue("/Users/me/Downloads/renamed.pdf")
  const result = api.downloadWorkspaceFile("/repo", "paper.pdf", "paper.pdf")
  await waitFor(() => expect(commands).toHaveLength(1))
  expect(commands[0].command).toBe("remote_download_workspace_file")
  expect(await screen.findByText("Preparing download…")).toBeVisible()
  progress(0, { loaded: 1024, total: 4096 })
  expect(
    screen.getByRole("progressbar", { name: "renamed.pdf" })
  ).toHaveAttribute("aria-valuenow", "25")
  fireEvent.click(screen.getByText("Hide progress"))
  await waitFor(() => expect(screen.queryByRole("progressbar")).toBeNull())
  view.unmount()
  progress(0, { loaded: 3072, total: 4096 })
  showPanel()
  fireEvent.click(screen.getByRole("button", { name: "1 active download" }))
  expect(await screen.findByText("75%")).toBeVisible()
  await act(async () => {
    commands[0].finish(4096)
    await result
  })
  expect(listeners.size).toBe(0)
  fireEvent.click(screen.getByTitle("Show in folder"))
  await waitFor(() =>
    expect(mocks.reveal).toHaveBeenCalledWith("/Users/me/Downloads/renamed.pdf")
  )
})

it("isolates concurrent requests, ignores foreign and upload events, and cancels just the selected ZIP", async () => {
  const { api, commands, call, progress, listeners } = shell()
  showPanel()
  mocks.save.mockResolvedValue("/tmp/report.zip")
  const first = api.downloadWorkspaceDir("/repo", "report", "report")
  await waitFor(() => expect(commands).toHaveLength(1))
  const second = api.downloadWorkspaceFile("/repo", "report.zip", "report.zip")
  await waitFor(() => expect(commands).toHaveLength(2))
  expect(commands[0].command).toBe("remote_download_workspace_dir")
  progress(0, { loaded: 4096 })
  progress(1, { loaded: 10, total: 100 })
  progress(1, { direction: "upload", loaded: 99, total: 100 })
  progress(1, { connectionId: 8, loaded: 99, total: 100 })
  progress(1, { windowInstanceId: "another", loaded: 99, total: 100 })
  const [file, zip] = await screen.findAllByRole("progressbar")
  expect(file).toHaveAttribute("aria-valuenow", "10")
  expect(zip).not.toHaveAttribute("aria-valuenow")
  expect(screen.getByText("4 KB received")).toBeVisible()
  fireEvent.click(screen.getAllByTitle("Cancel download")[1])
  expect(call).toHaveBeenLastCalledWith("remote_cancel_workspace_transfer", {
    connectionId: 7,
    windowInstanceId: "owner",
    transferId: "native-0",
  })
  await act(async () => {
    commands[0].finish(0, true)
    expect(await first).toEqual({ status: "cancelled" })
  })
  expect(screen.getByText("Cancelled")).toBeVisible()
  fireEvent.click(screen.getByText("Clear history"))
  expect(listeners.size).toBe(1)
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "10")
  await act(async () => {
    commands[1].fail(new Error("disk full"))
    await expect(second).rejects.toThrow("disk full")
  })
  expect(screen.getByText("disk full")).toBeVisible()
  expect(listeners.size).toBe(0)
})

it("leaves a cancelled save silent and remembers background mode for the next download", async () => {
  const { api, commands, listeners } = shell()
  const view = showPanel()
  mocks.save.mockResolvedValueOnce(null).mockResolvedValue("/tmp/file.md")
  await api.downloadWorkspaceFile("/repo", "file.md", "file.md")
  expect(commands).toHaveLength(0)
  expect(listeners.size).toBe(0)
  fireEvent.click(screen.getByRole("button", { name: "Downloads" }))
  fireEvent.click(await screen.findByRole("switch"))
  view.unmount()
  showPanel()
  const result = api.downloadWorkspaceFile("/repo", "file.md", "file.md")
  await waitFor(() => expect(commands).toHaveLength(1))
  expect(screen.queryByRole("dialog")).toBeNull()
  expect(mocks.info).toHaveBeenCalledWith(
    "Downloading file.md in the background",
    expect.anything()
  )
  await act(async () => {
    commands[0].finish(0)
    await result
  })
})
