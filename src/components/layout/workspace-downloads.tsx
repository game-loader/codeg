"use client"

import { useEffect, useState } from "react"
import {
  CheckCircle2,
  CircleAlert,
  Download,
  FolderOpen,
  X,
} from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
import {
  setBackgroundDownloads,
  useBackgroundDownloads,
} from "@/hooks/use-background-downloads"
import { toErrorMessage } from "@/lib/app-error"
import { formatBytes } from "@/lib/harness/display"
import { cn } from "@/lib/utils"
import {
  isDownloading,
  useWorkspaceDownloads,
  type WorkspaceDownload,
} from "@/lib/workspace-downloads"

function percentage({ loaded, total }: WorkspaceDownload) {
  return total && total > 0
    ? Math.min(100, Math.floor((100 * loaded) / total))
    : null
}

function DownloadRow({ item }: { item: WorkspaceDownload }) {
  const t = useTranslations("MultiHost.downloads")
  const locale = useLocale()
  const active = isDownloading(item)
  const percent = percentage(item)
  const failed = item.state === "failed"
  const done = item.state === "done"
  const Icon = done ? CheckCircle2 : failed ? CircleAlert : Download
  const size = formatBytes(item.loaded, locale)
  const label =
    item.state === "running"
      ? item.total != null
        ? `${size} / ${formatBytes(item.total, locale)}`
        : t("received", { size })
      : item.state === "done"
        ? t("saved", { size })
        : t(item.state)

  const reveal = async () => {
    try {
      // The path came from the local Save As dialog, even in a remote window.
      const { revealItemInDir } = await import("@tauri-apps/plugin-opener")
      await revealItemInDir(item.path)
    } catch (error) {
      toast.error(t("revealFailed"), { description: toErrorMessage(error) })
    }
  }

  const cancel = async () => {
    try {
      await item.cancel?.()
    } catch (error) {
      toast.error(t("cancelFailed"), { description: toErrorMessage(error) })
    }
  }

  return (
    <li className="flex items-start gap-2.5 px-4 py-3">
      <Icon
        aria-hidden
        className={cn(
          "mt-0.5 size-4 shrink-0 text-muted-foreground",
          active && "text-primary",
          done && "text-emerald-600 dark:text-emerald-400",
          failed && "text-destructive"
        )}
      />
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="truncate font-medium" title={item.path}>
          {item.name}
        </div>
        {active && (
          <div
            role="progressbar"
            aria-label={item.name}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent ?? undefined}
            aria-valuetext={label}
            className="h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <div
              className={cn(
                "h-full rounded-full bg-primary",
                percent === null
                  ? "w-1/3 motion-safe:animate-[browser-loading_1.4s_ease-in-out_infinite]"
                  : "origin-left motion-safe:transition-transform"
              )}
              style={
                percent === null
                  ? undefined
                  : { transform: `scaleX(${percent / 100})` }
              }
            />
          </div>
        )}
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
          {item.host && (
            <span className="truncate" title={item.host}>
              {item.host} ·
            </span>
          )}
          <span className={cn("shrink-0", failed && "text-destructive")}>
            {label}
          </span>
          {active && percent !== null && (
            <span className="ms-auto">{percent}%</span>
          )}
        </div>
        {failed && (
          <p className="text-xs text-destructive wrap-anywhere">{item.error}</p>
        )}
        {done && (
          <p
            className="truncate text-xs text-muted-foreground"
            title={item.path}
          >
            {item.path}
          </p>
        )}
      </div>
      {done && (
        <Button
          size="icon"
          variant="ghost"
          className="size-7"
          title={t("reveal")}
          aria-label={t("reveal")}
          onClick={() => void reveal()}
        >
          <FolderOpen className="size-4" />
        </Button>
      )}
      {active && (
        <Button
          size="icon"
          variant="ghost"
          className="size-7"
          title={t("cancel")}
          aria-label={t("cancelFile", { name: item.name })}
          disabled={!item.cancel || item.state === "cancelling"}
          onClick={() => void cancel()}
        >
          <X className="size-4" />
        </Button>
      )}
    </li>
  )
}

export function WorkspaceDownloads({ compact = false }: { compact?: boolean }) {
  const t = useTranslations("MultiHost.downloads")
  const { items, clearFinished, unread } = useWorkspaceDownloads()
  const background = useBackgroundDownloads()
  const [open, setOpen] = useState(false)

  const active = items.filter(isDownloading)
  const percent = active.length === 1 ? percentage(active[0]) : null
  const title = active.length
    ? t("active", { count: active.length })
    : t("title")

  useEffect(
    () =>
      useWorkspaceDownloads.subscribe(({ items }, prev) => {
        const newest = items[0]
        if (!newest || items.length <= prev.items.length) return
        if (!background) setOpen(true)
        else
          toast.info(t("started", { name: newest.name }), {
            duration: 3000,
            action: { label: t("show"), onClick: () => setOpen(true) },
          })
      }),
    [background, t]
  )

  function show(visible: boolean) {
    if (!visible) useWorkspaceDownloads.setState({ unread: null })
    setOpen(visible)
  }

  return (
    <Popover open={open} onOpenChange={show}>
      <PopoverTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          aria-label={title}
          title={title}
          className={cn(
            "relative shrink-0",
            compact && "size-6",
            active.length > 0 && "text-primary"
          )}
        >
          <Download className={compact ? "size-3.5" : "size-4"} />
          {!open && unread && (
            <span
              aria-hidden
              className={cn(
                "absolute end-0.5 top-0.5 size-1.5 rounded-full",
                unread === "failed" ? "bg-destructive" : "bg-emerald-500"
              )}
            />
          )}
          {active.length > 0 && (
            <span
              aria-hidden
              className="absolute inset-x-1 bottom-0 h-0.5 overflow-hidden rounded-full bg-muted-foreground/25"
            >
              <span
                className={cn(
                  "block h-full bg-primary",
                  percent === null && "motion-safe:animate-pulse"
                )}
                style={{ width: percent === null ? "100%" : `${percent}%` }}
              />
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        side={compact ? "top" : "bottom"}
        aria-label={t("title")}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        className="w-[min(23rem,calc(100vw-1rem))] gap-0 overflow-hidden p-0"
      >
        <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
          <h2 className="font-semibold">{title}</h2>
          {items.length > active.length && (
            <Button variant="ghost" size="sm" onClick={clearFinished}>
              {t("clear")}
            </Button>
          )}
        </div>
        {items.length ? (
          <ul className="max-h-[min(44vh,22rem)] divide-y overflow-y-auto overscroll-contain">
            {items.map((item) => (
              <DownloadRow key={item.id} item={item} />
            ))}
          </ul>
        ) : (
          <p className="px-4 py-6 text-center text-muted-foreground">
            {t("empty")}
          </p>
        )}
        <div className="flex items-center justify-between gap-2 border-t px-4 py-3">
          <label className="flex min-w-0 cursor-pointer items-center gap-2 text-xs">
            <Switch
              checked={background}
              onCheckedChange={setBackgroundDownloads}
              aria-label={t("background")}
            />
            {t("background")}
          </label>
          <Button size="sm" variant="secondary" onClick={() => show(false)}>
            {active.length ? t("hide") : t("close")}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
