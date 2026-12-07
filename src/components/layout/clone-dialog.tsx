"use client"

import { useAppWorkspaceStore as legacyWorkspace } from "@/stores/app-workspace-store"
import { useBackendStores } from "@/contexts/backend-stores-selection-context"
import { useBackendApi } from "@/contexts/backend-client-context"
import { useState, useEffect, type ReactNode } from "react"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

import { toErrorMessage } from "@/lib/app-error"
import { joinFsPath } from "@/lib/path-utils"
import type { FolderDetail } from "@/lib/types"
import { useGitCredential } from "@/contexts/git-credential-context"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { DirectoryPathInput } from "@/components/shared/directory-path-input"

interface CloneDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /**
   * Called once the cloned repository has been opened as a workspace folder —
   * the same hook `WorkspaceFolderDialog` offers, so a caller can act on the
   * new folder (the sidebar files it into the group the clone started from).
   * It is the callback of the render the Clone click happened in, so a clone
   * still finishing after the dialog was reopened elsewhere reports to the
   * caller that started it.
   */
  onFolderOpened?: (folder: FolderDetail) => void
  /**
   * The multi-host workspace's machine picker, drawn above the form. The
   * caller mounts this dialog under the picked machine's providers, so the
   * clone, the directory browser and the folder it opens all run there.
   */
  source?: { value: string; onChange(value: string): void }
  available?: boolean
  renderMachinePicker?: (options: { disabled: boolean }) => ReactNode
}

/** Accept Git remote URLs as before, and turn a pasted GitHub page into the repository URL. */
function cloneSource(input: string) {
  let url = input.trim()
  if (!url || url.startsWith("-")) return null
  if (/^(?:www\.)?github\.com\//i.test(url)) url = "https://" + url
  if (/^https?:\/\/(?:www\.)?github\.com(?:\/|$)/i.test(url)) {
    const parts = url.split(/[?#]/, 1)[0].split("/").slice(3)
    const owner = parts[0]
    const name = parts[1]?.replace(/\.git$/i, "")
    if (
      !owner ||
      !/^[\w.-]+$/.test(owner) ||
      !name ||
      !/^[\w.-]+$/.test(name) ||
      /^\.{1,2}$/.test(name) ||
      /^\.{1,2}$/.test(owner)
    )
      return null
    return { url: "https://github.com/" + owner + "/" + name + ".git", name }
  }
  const name = url
    .split(/[?#]/, 1)[0]
    .replace(/\/+$/, "")
    .split(/[/:\\]/)
    .pop()
    ?.replace(/\.git$/, "")
  if (!name || name === "." || name === "..") return null
  return { url, name }
}

export function CloneDialog({
  open,
  onOpenChange,
  onFolderOpened,
  renderMachinePicker,
  source,
  available = true,
}: CloneDialogProps) {
  const backendStores = useBackendStores({ workspace: legacyWorkspace })
  const useAppWorkspaceStore = backendStores.workspace

  const backendApi = useBackendApi()

  const t = useTranslations("Folder.cloneDialog")
  const tToasts = useTranslations("Folder.toasts")
  const openFolder = useAppWorkspaceStore((s) => s.openFolder)
  const { withCredentialRetry } = useGitCredential()
  const [localUrl, setLocalUrl] = useState("")
  const url = source?.value ?? localUrl
  const setUrl = source?.onChange ?? setLocalUrl
  const [homeDir, setHomeDir] = useState("")
  const [chosenDir, setChosenDir] = useState<string | null>(null)
  const [cloning, setCloning] = useState(false)
  const [clonedPath, setClonedPath] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const remote = cloneSource(url)
  const targetDir = chosenDir ?? homeDir
  const fullPath =
    remote && targetDir.trim() ? joinFsPath(targetDir.trim(), remote.name) : ""
  const locked = cloning || clonedPath !== null

  useEffect(() => {
    if (!open || !available) return
    let active = true
    void backendApi
      .getHomeDirectory()
      .then((path) => {
        if (active) setHomeDir(path)
      })
      .catch(() => {
        /* A directory can still be entered or browsed. */
      })
    return () => {
      active = false
    }
  }, [open, available, backendApi])

  const resetForm = () => {
    setUrl("")
    setChosenDir(null)
    setClonedPath(null)
    setError(null)
  }

  const handleClone = async () => {
    if (!remote || !fullPath || !available || cloning) return
    setCloning(true)
    setError(null)
    try {
      if (!clonedPath) {
        await withCredentialRetry(
          (creds) => backendApi.cloneRepository(remote.url, fullPath, creds),
          { remoteUrl: remote.url }
        )
        setClonedPath(fullPath)
      }
      const detail = await openFolder(clonedPath ?? fullPath)
      onFolderOpened?.(detail)
      onOpenChange(false)
      resetForm()
    } catch (err) {
      const msg = toErrorMessage(err)
      setError(msg)
      toast.error(tToasts("cloneFailed"), { description: msg })
    } finally {
      setCloning(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v && cloning) return
        onOpenChange(v)
        if (!v) resetForm()
      }}
    >
      <DialogContent
        className="sm:max-w-md"
        aria-describedby="clone-project-description"
      >
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription id="clone-project-description">
            {t("destinationHint")}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            void handleClone()
          }}
        >
          {renderMachinePicker?.({ disabled: locked })}
          <div className="space-y-2">
            <Label htmlFor="clone-repo-url">{t("repositoryUrl")}</Label>
            <Input
              id="clone-repo-url"
              placeholder={t("repositoryUrlPlaceholder")}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={locked}
              autoCapitalize="none"
              spellCheck={false}
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="clone-target-dir">{t("directory")}</Label>
            <DirectoryPathInput
              id="clone-target-dir"
              placeholder={t("directoryPlaceholder")}
              value={targetDir}
              onValueChange={setChosenDir}
              disabled={locked}
              browseLabel={t("browseDirectory")}
            />
            {fullPath && (
              <p className="break-all text-[13px] text-muted-foreground">
                {t("clonePath", { path: fullPath })}
              </p>
            )}
          </div>
          {url.trim() && !remote && (
            <p role="alert" className="text-sm text-destructive">
              {t("invalidUrl")}
            </p>
          )}
          {!available && (
            <p role="status" className="text-sm text-destructive">
              {t("machineUnavailable")}
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {clonedPath && t("openCloneFailed", { path: clonedPath })} {error}
            </p>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                resetForm()
                onOpenChange(false)
              }}
              disabled={cloning}
              type="button"
            >
              {t("cancel")}
            </Button>
            <Button disabled={!fullPath || !available || cloning} type="submit">
              {cloning && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {t(clonedPath ? "openClone" : cloning ? "cloning" : "clone")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
