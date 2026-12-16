import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { NextIntlClientProvider } from "next-intl"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { BackendClientProvider } from "@/contexts/backend-client-context"
import enMessages from "@/i18n/messages/en.json"
import { WORKSPACE_DOWNLOAD_CANCELLED } from "@/lib/api"
import type { BackendClient } from "@/lib/backend/types"

const mocks = vi.hoisted(() => ({
  isLocalDesktop: vi.fn(() => true),
  openLocalFile: vi.fn(async () => {}),
  revealItemInDir: vi.fn(async () => {}),
  copyTextFromMenu: vi.fn(async () => true),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  ancestorContextMenu: vi.fn(),
  ancestorPointerDown: vi.fn(),
  folderPath: "/repo" as string | undefined,
  getHomeDirectory: vi.fn<() => Promise<string>>(),
  isWorkspaceFileApiAvailable: vi.fn(() => true),
  downloadWorkspaceFile:
    vi.fn<
      (
        root: string,
        path: string,
        name: string
      ) => Promise<{ status: string; savedPath?: string }>
    >(),
}))

vi.mock("@/lib/platform", () => ({
  isLocalDesktop: mocks.isLocalDesktop,
  openLocalFile: mocks.openLocalFile,
  revealItemInDir: mocks.revealItemInDir,
}))

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>()
  return {
    ...actual,
    getHomeDirectory: mocks.getHomeDirectory,
    isWorkspaceFileApiAvailable: mocks.isWorkspaceFileApiAvailable,
    downloadWorkspaceFile: mocks.downloadWorkspaceFile,
  }
})

vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}))

vi.mock("@/contexts/active-folder-context", () => ({
  useActiveFolder: () => ({
    activeFolderId: 1,
    activeFolder: mocks.folderPath ? { path: mocks.folderPath } : null,
  }),
}))

vi.mock("@/lib/utils", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/utils")>()
  return { ...actual, copyTextFromMenu: mocks.copyTextFromMenu }
})

import {
  FileReferenceActions,
  resolveFileReferenceTarget,
  systemFileManagerLabelKey,
} from "./file-reference-actions"
import { resetHomeDirCacheForTests } from "@/lib/file-open-target"
import { MarkdownImageProvider } from "@/components/ai-elements/markdown-local-image"

function renderActions(target: string, rootOrClient?: string | BackendClient) {
  const transcriptRoot =
    typeof rootOrClient === "string" ? rootOrClient : undefined
  const client = typeof rootOrClient === "object" ? rootOrClient : undefined
  const actions = (
    <FileReferenceActions target={target}>
      <button type="button" data-testid="badge">
        app.ts
      </button>
    </FileReferenceActions>
  )
  const badge = (
    // The outer handler stands in for the conversation panel's own context menu
    // (copy text / export / …), which wraps the whole transcript.
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <div
        onContextMenu={mocks.ancestorContextMenu}
        onPointerDown={mocks.ancestorPointerDown}
      >
        {transcriptRoot ? (
          <MarkdownImageProvider rootPath={transcriptRoot}>
            {actions}
          </MarkdownImageProvider>
        ) : (
          actions
        )}
      </div>
    </NextIntlClientProvider>
  )
  return render(
    client ? (
      <BackendClientProvider client={client}>{badge}</BackendClientProvider>
    ) : (
      badge
    )
  )
}

/** The context-menu trigger wrapped around the badge. */
function trigger(): HTMLElement {
  const element = document.querySelector<HTMLElement>("[data-file-actions]")
  if (!element) throw new Error("expected a context-menu trigger on the badge")
  return element
}

/** Right-click the file name. */
function openMenu(): void {
  fireEvent.contextMenu(trigger())
}

function item(name: string): HTMLElement {
  return screen.getByRole("menuitem", { name })
}

describe("resolveFileReferenceTarget", () => {
  it("resolves a file:// uri, dropping the line-range fragment", () => {
    expect(
      resolveFileReferenceTarget("file:///repo/src/app.ts#L10-25", "/repo")
    ).toEqual({ absolute: "/repo/src/app.ts", relative: "src/app.ts" })
  })

  it("resolves the sanitize-safe Windows form back to a drive path", () => {
    expect(
      resolveFileReferenceTarget("/C:/repo/src/app.ts", "C:/repo")
    ).toEqual({ absolute: "C:/repo/src/app.ts", relative: "src/app.ts" })
  })

  it("joins an explicitly-relative path onto the active folder", () => {
    expect(resolveFileReferenceTarget("./src/app.ts", "/repo")).toEqual({
      absolute: "/repo/src/app.ts",
      relative: "src/app.ts",
    })
  })

  it("reports no relative form for a file outside the folder", () => {
    expect(resolveFileReferenceTarget("/elsewhere/a.ts", "/repo")).toEqual({
      absolute: "/elsewhere/a.ts",
      relative: null,
    })
  })

  it("resolves dot segments the way the opener does before placing the file", () => {
    // `../site/a.md` opens `/site/a.md`: outside the folder, so no relative
    // form even though `/repo/../site/a.md` starts with it.
    expect(resolveFileReferenceTarget("../site/a.md", "/repo")).toEqual({
      absolute: "/site/a.md",
      relative: null,
    })
    expect(resolveFileReferenceTarget("./src/../a.md", "/repo")).toEqual({
      absolute: "/repo/a.md",
      relative: "a.md",
    })
    // …and places it against the folder resolved the same way.
    expect(resolveFileReferenceTarget("./a.md", "/repo/../site")).toEqual({
      absolute: "/site/a.md",
      relative: "a.md",
    })
  })

  it("keeps a ~ path in tilde form (home only resolves through the backend)", () => {
    expect(resolveFileReferenceTarget("~/notes/todo.md", "/repo")).toEqual({
      absolute: "~/notes/todo.md",
      relative: null,
    })
  })

  it("returns null for anything that isn't a local file", () => {
    expect(
      resolveFileReferenceTarget("https://example.com", "/repo")
    ).toBeNull()
    expect(resolveFileReferenceTarget("codeg://embedded/x", "/repo")).toBeNull()
    // Relative with no active folder: nothing could be revealed or copied.
    expect(resolveFileReferenceTarget("./src/app.ts", null)).toBeNull()
  })
})

describe("systemFileManagerLabelKey", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it.each([
    ["MacIntel", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "Finder"],
    ["Win32", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "Explorer"],
    ["Linux x86_64", "Mozilla/5.0 (X11; Linux x86_64)", "FileManager"],
  ])("maps %s to openIn%s", (platform, userAgent, expected) => {
    vi.stubGlobal("navigator", { platform, userAgent })
    expect(systemFileManagerLabelKey()).toBe(`openIn${expected}`)
  })
})

describe("FileReferenceActions", () => {
  beforeEach(() => {
    mocks.isLocalDesktop.mockReturnValue(true)
    mocks.openLocalFile.mockReset()
    mocks.openLocalFile.mockResolvedValue(undefined)
    mocks.revealItemInDir.mockResolvedValue(undefined)
    mocks.copyTextFromMenu.mockResolvedValue(true)
    mocks.copyTextFromMenu.mockClear()
    mocks.revealItemInDir.mockClear()
    mocks.toastSuccess.mockClear()
    mocks.toastError.mockClear()
    mocks.ancestorContextMenu.mockClear()
    mocks.ancestorPointerDown.mockClear()
    mocks.folderPath = "/repo"
    mocks.getHomeDirectory.mockReset()
    mocks.getHomeDirectory.mockResolvedValue("/Users/me")
    resetHomeDirCacheForTests()
    mocks.isWorkspaceFileApiAvailable.mockReturnValue(true)
    mocks.downloadWorkspaceFile.mockReset()
    mocks.downloadWorkspaceFile.mockResolvedValue({ status: "started" })
  })

  it("passes the badge through untouched when the target has no local path", () => {
    const { container } = renderActions("codeg://embedded/abc-123")
    expect(screen.getByTestId("badge")).toBeInTheDocument()
    expect(document.querySelector("[data-file-actions]")).toBeNull()

    // …and its right-click still reaches the conversation panel's own menu.
    fireEvent.contextMenu(screen.getByTestId("badge"))
    expect(mocks.ancestorContextMenu).toHaveBeenCalled()
    expect(container.querySelector("[role='menu']")).toBeNull()
  })

  it("opens on right-click, and only on right-click", () => {
    renderActions("file:///repo/src/app.ts")
    // A left click belongs to the badge (it opens the file in the workspace).
    fireEvent.click(trigger())
    expect(screen.queryByRole("menu")).toBeNull()

    openMenu()
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("keeps a touch long-press from arming the conversation menu too", () => {
    renderActions("file:///repo/src/app.ts")
    // jsdom's fireEvent.pointerDown drops `pointerType`, so pin it by hand.
    const event = new MouseEvent("pointerdown", {
      bubbles: true,
      cancelable: true,
    })
    Object.defineProperty(event, "pointerType", { value: "touch" })
    fireEvent(trigger(), event)

    expect(mocks.ancestorPointerDown).not.toHaveBeenCalled()
  })

  it("keeps the right-click from also opening the conversation menu", () => {
    renderActions("file:///repo/src/app.ts")
    openMenu()

    expect(screen.getByRole("menu")).toBeInTheDocument()
    // The transcript is wrapped in the conversation panel's own context menu;
    // both opening at once was the bug this stopPropagation fixes.
    expect(mocks.ancestorContextMenu).not.toHaveBeenCalled()
  })

  it.each([
    ["file:///repo/src/app.ts#L10-25", "/repo/src/app.ts"],
    ["./src/../notes/方案.md:12", "/repo/notes/方案.md"],
    ["/F:/github/codeg/docs/方案.md#L10", "F:/github/codeg/docs/方案.md"],
    ["file:///elsewhere/a.pdf", "/elsewhere/a.pdf"],
  ])("opens %s with the default application", async (target, absolute) => {
    renderActions(target)
    openMenu()

    fireEvent.click(item("Open with default app"))
    await waitFor(() => {
      expect(mocks.openLocalFile).toHaveBeenCalledWith(absolute)
    })
    expect(mocks.revealItemInDir).not.toHaveBeenCalled()
  })

  it("expands the home directory before opening with the default app", async () => {
    renderActions("~/notes/方案.md:12")
    openMenu()

    fireEvent.click(item("Open with default app"))
    await waitFor(() => {
      expect(mocks.openLocalFile).toHaveBeenCalledWith(
        "/Users/me/notes/方案.md"
      )
    })
  })

  it("reports a default-application failure", async () => {
    mocks.openLocalFile.mockRejectedValue(
      new Error("No associated application")
    )
    renderActions("file:///repo/src/app.ts")
    openMenu()

    fireEvent.click(item("Open with default app"))
    await waitFor(() => {
      expect(mocks.toastError).toHaveBeenCalledWith(
        "Failed to open local file",
        { description: "No associated application" }
      )
    })
  })

  it("disables system opening when a relative path cannot be resolved", () => {
    mocks.folderPath = undefined
    renderActions("./src/app.ts")
    openMenu()

    expect(item("Open with default app")).toHaveAttribute("data-disabled")
    expect(screen.getByRole("menuitem", { name: /^Open in/ })).toHaveAttribute(
      "data-disabled"
    )
  })

  it("reveals the absolute path in the file manager", async () => {
    renderActions("file:///repo/src/app.ts#L10-25")
    openMenu()

    fireEvent.click(screen.getByRole("menuitem", { name: /^Open in/ }))
    await waitFor(() => {
      expect(mocks.revealItemInDir).toHaveBeenCalledWith("/repo/src/app.ts")
    })
    expect(mocks.openLocalFile).not.toHaveBeenCalled()
  })

  it("copies the relative and the absolute path", async () => {
    renderActions("file:///repo/src/app.ts")
    openMenu()

    fireEvent.click(item("Copy relative path"))
    await waitFor(() => {
      expect(mocks.copyTextFromMenu).toHaveBeenCalledWith("src/app.ts")
    })
    expect(mocks.toastSuccess).toHaveBeenCalled()

    openMenu()
    fireEvent.click(item("Copy absolute path"))
    await waitFor(() => {
      expect(mocks.copyTextFromMenu).toHaveBeenCalledWith("/repo/src/app.ts")
    })
  })

  it("toasts when the copy fails", async () => {
    mocks.copyTextFromMenu.mockResolvedValue(false)
    renderActions("file:///repo/src/app.ts")
    openMenu()

    fireEvent.click(item("Copy absolute path"))
    await waitFor(() => {
      expect(mocks.toastError).toHaveBeenCalled()
    })
    expect(mocks.toastSuccess).not.toHaveBeenCalled()
  })

  it("disables the relative copy for a file outside the active folder", () => {
    renderActions("file:///elsewhere/a.ts")
    openMenu()

    expect(item("Copy relative path")).toHaveAttribute("data-disabled")
    expect(item("Copy absolute path")).not.toHaveAttribute("data-disabled")
  })

  /** In web / remote-desktop mode both system rows would be dead: the file is
   * on a host this window cannot reach. */
  it("hides the system rows when the file is on another host (web / remote)", () => {
    mocks.isLocalDesktop.mockReturnValue(false)
    renderActions("file:///repo/src/app.ts")
    openMenu()

    expect(screen.queryByRole("menuitem", { name: /^Open in/ })).toBeNull()
    expect(
      screen.queryByRole("menuitem", { name: "Open with default app" })
    ).toBeNull()
    expect(item("Copy absolute path")).toBeInTheDocument()
  })

  it("downloads through the retained remote pane even when the default platform is local", async () => {
    const downloadWorkspaceFile = vi.fn(async () => ({ status: "started" }))
    const client = {
      key: "remote:7",
      api: {
        getHomeDirectory: async () => "/srv/remote",
        isWorkspaceFileApiAvailable: () => true,
        downloadWorkspaceFile,
      },
      platform: { isLocalDesktop: () => false },
    } as unknown as BackendClient
    renderActions("~/notes/todo.md", client)
    openMenu()

    expect(
      screen.queryByRole("menuitem", { name: "Open with default app" })
    ).toBeNull()
    expect(screen.queryByRole("menuitem", { name: /^Open in/ })).toBeNull()
    fireEvent.click(item("Download file"))
    await waitFor(() => {
      expect(downloadWorkspaceFile).toHaveBeenCalledWith(
        "/srv/remote/notes",
        "todo.md",
        "todo.md"
      )
    })
    expect(mocks.downloadWorkspaceFile).not.toHaveBeenCalled()
    expect(mocks.getHomeDirectory).not.toHaveBeenCalled()
  })

  /** In web / remote-desktop mode the file sits on a host the browser can't
   * reach, so the download ticket is the only way to get the bytes out. */
  it("downloads through the workspace ticket, rooted at the active folder", async () => {
    renderActions("file:///repo/src/app.ts#L10-25")
    openMenu()

    fireEvent.click(item("Download file"))
    await waitFor(() => {
      expect(mocks.downloadWorkspaceFile).toHaveBeenCalledWith(
        "/repo",
        "src/app.ts",
        "app.ts"
      )
    })
    // The browser's own download manager reports progress; a toast on top of
    // it would be noise.
    expect(mocks.toastSuccess).not.toHaveBeenCalled()
  })

  it("downloads from the folder the way the opener resolves it", async () => {
    // A click on `./a.md` under `/repo/../site` opens `/site/a.md`; the
    // download has to fetch that same file, so it is rooted the same way.
    mocks.folderPath = "/repo/../site"
    renderActions("./a.md")
    openMenu()

    fireEvent.click(item("Download file"))
    await waitFor(() => {
      expect(mocks.downloadWorkspaceFile).toHaveBeenCalledWith(
        "/site",
        "a.md",
        "a.md"
      )
    })
    expect(mocks.downloadWorkspaceFile).toHaveBeenCalledTimes(1)
  })

  it("resolves a relative path against the transcript's root, as a click opens it", async () => {
    // An assistant's reply names files in its working directory, not in the
    // folder active in the workspace (`/repo`).
    renderActions("./notes/a.md", "/home/me/assistant")
    openMenu()

    fireEvent.click(item("Copy absolute path"))
    await waitFor(() => {
      expect(mocks.copyTextFromMenu).toHaveBeenCalledWith(
        "/home/me/assistant/notes/a.md"
      )
    })

    openMenu()
    fireEvent.click(item("Download file"))
    await waitFor(() => {
      expect(mocks.downloadWorkspaceFile).toHaveBeenCalledWith(
        "/home/me/assistant",
        "notes/a.md",
        "a.md"
      )
    })
  })

  it("keeps an absolute link into the active folder downloadable under another transcript root", async () => {
    renderActions("file:///repo/src/app.ts", "/home/me/assistant")
    openMenu()

    fireEvent.click(item("Download file"))
    await waitFor(() => {
      expect(mocks.downloadWorkspaceFile).toHaveBeenCalledWith(
        "/repo",
        "src/app.ts",
        "app.ts"
      )
    })
  })

  it("downloads a `../` file outside the folder without offering a relative copy", async () => {
    renderActions("../site/a.md")
    openMenu()

    expect(item("Copy relative path")).toHaveAttribute("data-disabled")
    expect(item("Download file")).not.toHaveAttribute("data-disabled")
    expect(item("Copy absolute path")).not.toHaveAttribute("data-disabled")

    fireEvent.click(item("Download file"))
    await waitFor(() => {
      expect(mocks.downloadWorkspaceFile).toHaveBeenCalledWith(
        "/site",
        "a.md",
        "a.md"
      )
    })
  })

  it.each([
    ["file:///elsewhere/a.ts", "/repo", "/elsewhere"],
    ["/elsewhere/a.ts", "/repo", "/elsewhere"],
    ["/elsewhere/a.ts", undefined, "/elsewhere"],
    ["/a.ts", undefined, "/"],
    ["/C:/elsewhere/a.ts", "C:/repo", "C:/elsewhere"],
    ["D:\\exports\\a.ts", "C:/repo", "D:/exports"],
    ["C:/a.ts", undefined, "C:/"],
  ] as const)(
    "downloads %s using its containing directory with active folder %s",
    async (target, folderPath, rootPath) => {
      mocks.folderPath = folderPath
      renderActions(target)
      openMenu()

      expect(item("Copy relative path")).toHaveAttribute("data-disabled")
      expect(item("Download file")).not.toHaveAttribute("data-disabled")
      fireEvent.click(item("Download file"))
      await waitFor(() => {
        expect(mocks.downloadWorkspaceFile).toHaveBeenCalledWith(
          rootPath,
          "a.ts",
          "a.ts"
        )
      })
      expect(mocks.downloadWorkspaceFile).toHaveBeenCalledTimes(1)
      expect(mocks.getHomeDirectory).not.toHaveBeenCalled()
      expect(mocks.toastSuccess).not.toHaveBeenCalled()
      expect(mocks.toastError).not.toHaveBeenCalled()
    }
  )

  it.each(["/repo", undefined])(
    "expands a home path when downloading with active folder %s",
    async (folderPath) => {
      mocks.folderPath = folderPath
      renderActions("~/notes/../todo.md")
      openMenu()

      expect(item("Copy relative path")).toHaveAttribute("data-disabled")
      expect(item("Download file")).not.toHaveAttribute("data-disabled")
      expect(mocks.getHomeDirectory).not.toHaveBeenCalled()
      fireEvent.click(item("Download file"))
      await waitFor(() => {
        expect(mocks.downloadWorkspaceFile).toHaveBeenCalledWith(
          "/Users/me",
          "todo.md",
          "todo.md"
        )
      })
      expect(mocks.getHomeDirectory).toHaveBeenCalledTimes(1)
      expect(mocks.toastError).not.toHaveBeenCalled()
    }
  )

  it("toasts when the home directory cannot be expanded", async () => {
    mocks.getHomeDirectory.mockRejectedValue(new Error("Home unavailable"))
    renderActions("~/notes/todo.md")
    openMenu()

    fireEvent.click(item("Download file"))
    await waitFor(() => {
      expect(mocks.toastError).toHaveBeenCalledWith(
        "Failed to download todo.md",
        { description: "Unable to resolve file path for download" }
      )
    })
    expect(mocks.downloadWorkspaceFile).not.toHaveBeenCalled()
    expect(mocks.toastSuccess).not.toHaveBeenCalled()
  })

  it.each(["/", "C:/"])(
    "toasts when %s cannot be split into a directory and filename",
    async (target) => {
      renderActions(target)
      openMenu()

      fireEvent.click(item("Download file"))
      await waitFor(() => {
        expect(mocks.toastError).toHaveBeenCalledWith(
          `Failed to download ${target}`,
          { description: "Unable to resolve file path for download" }
        )
      })
      expect(mocks.downloadWorkspaceFile).not.toHaveBeenCalled()
      expect(mocks.toastSuccess).not.toHaveBeenCalled()
    }
  )

  it("disables download for a relative path without an active folder", () => {
    mocks.folderPath = undefined
    renderActions("./src/app.ts")
    openMenu()

    expect(item("Download file")).toHaveAttribute("data-disabled")
    fireEvent.click(item("Download file"))
    expect(mocks.downloadWorkspaceFile).not.toHaveBeenCalled()
  })

  /** The remote-desktop path writes through a save dialog, so where the file
   * landed is the one outcome the user cannot see for themselves. */
  it.each(["file:///repo/src/app.ts", "file:///elsewhere/app.ts"])(
    "names the saved path when %s went through a save dialog",
    async (target) => {
      mocks.downloadWorkspaceFile.mockResolvedValue({
        status: "done",
        savedPath: "/Users/me/Downloads/app.ts",
      })
      renderActions(target)
      openMenu()

      fireEvent.click(item("Download file"))
      await waitFor(() => {
        expect(mocks.toastSuccess).toHaveBeenCalledWith(
          "Downloaded app.ts",
          expect.objectContaining({ description: "/Users/me/Downloads/app.ts" })
        )
      })
    }
  )

  it.each(["file:///repo/src/app.ts", "file:///elsewhere/app.ts"])(
    "toasts when downloading %s is refused",
    async (target) => {
      mocks.downloadWorkspaceFile.mockRejectedValue(new Error("File not found"))
      renderActions(target)
      openMenu()

      fireEvent.click(item("Download file"))
      await waitFor(() => {
        expect(mocks.toastError).toHaveBeenCalledWith(
          "Failed to download app.ts",
          expect.objectContaining({
            description: expect.stringMatching(/not found/),
          })
        )
      })
    }
  )

  it.each(["file:///repo/src/app.ts", "file:///elsewhere/app.ts"])(
    "does not toast when the save dialog for %s is cancelled",
    async (target) => {
      mocks.downloadWorkspaceFile.mockResolvedValue({
        status: WORKSPACE_DOWNLOAD_CANCELLED,
      })
      renderActions(target)
      openMenu()

      fireEvent.click(item("Download file"))
      await waitFor(() => {
        expect(mocks.downloadWorkspaceFile).toHaveBeenCalledTimes(1)
      })
      expect(mocks.toastSuccess).not.toHaveBeenCalled()
      expect(mocks.toastError).not.toHaveBeenCalled()
    }
  )

  /** A local desktop window opens the file straight off its own disk; routing
   * that through a download server would be the wrong tool. */
  it("hides the download row on a local desktop window", () => {
    mocks.isWorkspaceFileApiAvailable.mockReturnValue(false)
    renderActions("file:///repo/src/app.ts")
    openMenu()

    expect(screen.queryByRole("menuitem", { name: "Download file" })).toBeNull()
    expect(item("Copy absolute path")).toBeInTheDocument()
  })
})
