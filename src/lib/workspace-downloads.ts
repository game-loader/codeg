import { create } from "zustand"
import type { WorkspaceTransferProgress } from "@/lib/api"
import { toErrorMessage } from "@/lib/app-error"
import { randomUUID } from "@/lib/utils"

export interface WorkspaceDownload {
  id: string
  name: string
  path: string
  host?: string
  state:
    | "preparing"
    | "running"
    | "cancelling"
    | "cancelled"
    | "done"
    | "failed"
  loaded: number
  total: number | null
  error?: string
  cancel?: () => Promise<void>
}

export function isDownloading(item: WorkspaceDownload) {
  return (
    item.state === "preparing" ||
    item.state === "running" ||
    item.state === "cancelling"
  )
}

// One list per desktop window, independent of the visible machine, file tab or
// conversation. Only the preference is persisted, never local file paths.
const historyLimit = 20
export const useWorkspaceDownloads = create<{
  items: WorkspaceDownload[]
  // A completion toast may expire while the window is minimized.
  unread: "done" | "failed" | null
  clearFinished: () => void
}>((set) => ({
  items: [],
  unread: null,
  clearFinished: () =>
    set(({ items }) => ({ items: items.filter(isDownloading), unread: null })),
}))

interface DownloadResult {
  transferId: string
  bytes: number
  cancelled?: boolean
}

interface DownloadOptions {
  savePath: string
  host?: string
  listen: (
    handler: (event: WorkspaceTransferProgress) => void
  ) => Promise<() => void>
  cancel: (transferId: string) => Promise<boolean>
  run: (requestId: string) => Promise<DownloadResult>
}

/** Start after Save As. The scoped shell listener lives exactly as long as
 * the command, even when the initiating menu or whole workspace unmounts. */
export async function trackWorkspaceDownload({
  savePath,
  host,
  listen,
  cancel,
  run,
}: DownloadOptions): Promise<DownloadResult> {
  const id = randomUUID()
  let item: WorkspaceDownload = {
    id,
    host,
    path: savePath,
    name: savePath.split(/[\\/]/).pop() || savePath,
    state: "preparing",
    loaded: 0,
    total: null,
  }
  useWorkspaceDownloads.setState(({ items }) => ({ items: [item, ...items] }))

  function update(patch: Partial<WorkspaceDownload>) {
    if (!isDownloading(item)) return
    item = { ...item, ...patch }
    useWorkspaceDownloads.setState(({ items, unread }) => {
      const next = items.map((entry) => (entry.id === id ? item : entry))
      if (isDownloading(item)) return { items: next }
      let finished = 0
      return {
        unread:
          item.state === "failed" || unread === "failed"
            ? "failed"
            : item.state === "done"
              ? "done"
              : unread,
        items: next.filter(
          (entry) => isDownloading(entry) || ++finished <= historyLimit
        ),
      }
    })
  }

  let unlisten: (() => void) | undefined
  try {
    unlisten = await listen((event) => {
      if (
        event.direction !== "download" ||
        event.requestId !== id ||
        event.state !== "running" ||
        item.state === "cancelling"
      )
        return
      const { loaded, total, transferId } = event
      update({
        state: loaded > 0 || total != null ? "running" : "preparing",
        loaded,
        total,
        cancel:
          item.cancel ??
          (async () => {
            if (!isDownloading(item) || item.state === "cancelling") return
            const previous = item.state
            update({ state: "cancelling" })
            try {
              if (!(await cancel(transferId))) update({ state: previous })
            } catch (error) {
              update({ state: previous })
              throw error
            }
          }),
      })
    }).catch((error) => {
      // An unavailable event bridge must not prevent saving the file.
      console.error("[downloads] progress unavailable", error)
      return undefined
    })
    // The command's return is authoritative: a final progress event and
    // the IPC response can reach the webview in either order.
    const result = await run(id)
    if (result.cancelled) update({ state: "cancelled", cancel: undefined })
    else
      update({
        state: "done",
        loaded: result.bytes,
        total: result.bytes,
        cancel: undefined,
      })
    return result
  } catch (error) {
    update({ state: "failed", error: toErrorMessage(error), cancel: undefined })
    throw error
  } finally {
    unlisten?.()
  }
}
