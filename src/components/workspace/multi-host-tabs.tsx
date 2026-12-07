"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { useTranslations } from "next-intl"
import { File, Maximize2, Minimize2, SquarePen, X } from "lucide-react"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { ConversationStatusDot } from "@/components/conversations/conversation-status-dot"
import { STRIP_ICON_BTN } from "@/components/tabs/strip-icon-button"
import { cn, handleMiddleClickClose } from "@/lib/utils"
import type { ConversationStatus } from "@/lib/types"
import type { BlockingPromptKind } from "@/lib/blocking-prompts"
import {
  windowResourceKey,
  type WindowResourceRef,
} from "@/lib/backend/window-layout"

export interface WindowResourceTab {
  ref: WindowResourceRef
  title: string
  machineName: string
  dirty?: boolean
  running?: boolean
  status?: ConversationStatus
  isPinned?: boolean
  awaiting?: BlockingPromptKind
}

export function MultiHostTabs({
  tabs,
  selected,
  generationOf,
  onSelect,
  onClose,
  onPin,
  onNewConversation,
  renderTabActions,
  onTabAddMenuHost,
  paneMaximized,
  onToggleMaximized,
}: {
  tabs: readonly WindowResourceTab[]
  selected: WindowResourceRef | null
  generationOf?(key: WindowResourceRef["backendKey"]): number | undefined
  onSelect(ref: WindowResourceRef): void
  onClose(ref: WindowResourceRef): void
  onPin?(ref: WindowResourceRef): void
  onNewConversation?(): void
  renderTabActions?(ref: WindowResourceRef): ReactNode
  onTabAddMenuHost?(host: HTMLDivElement | null): void
  paneMaximized?: boolean
  onToggleMaximized?(): void
}) {
  const t = useTranslations("MultiHost")
  const menu = useTranslations("Folder.tabs")
  const tTabs = useTranslations("Folder.conversationCard")
  const tSidebar = useTranslations("Folder.sidebar")
  const stripRef = useRef<HTMLDivElement>(null)
  const selectedKey = selected ? windowResourceKey(selected) : null
  const activeIndex = tabs.findIndex(
    (tab) => windowResourceKey(tab.ref) === selectedKey
  )
  useEffect(() => {
    const active = stripRef.current?.querySelector('[data-active="true"]')
    active?.scrollIntoView?.({ block: "nearest", inline: "nearest" })
  }, [selectedKey])

  return (
    <div className="flex h-12 min-w-0 shrink-0 items-stretch border-b bg-sidebar">
      <div
        ref={stripRef}
        className="flex min-w-0 items-stretch overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
        role="tablist"
        aria-label={t("title")}
      >
        {tabs.map((tab, index) => {
          const key = windowResourceKey(tab.ref)
          const active = key === selectedKey
          const trigger = (
            <div
              role="tab"
              aria-label={`${tab.title} ${tab.machineName}`}
              aria-selected={active}
              tabIndex={active || (activeIndex < 0 && index === 0) ? 0 : -1}
              title={`${tab.machineName} · ${tab.title}`}
              onClick={() => onSelect(tab.ref)}
              onDoubleClick={() => onPin?.(tab.ref)}
              onMouseDown={(event) =>
                handleMiddleClickClose(event, () => onClose(tab.ref))
              }
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault()
                  onSelect(tab.ref)
                } else if (
                  ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)
                ) {
                  event.preventDefault()
                  const nextIndex =
                    event.key === "Home"
                      ? 0
                      : event.key === "End"
                        ? tabs.length - 1
                        : (index +
                            (event.key === "ArrowRight" ? 1 : -1) +
                            tabs.length) %
                          tabs.length
                  onSelect(tabs[nextIndex].ref)
                  stripRef.current
                    ?.querySelectorAll<HTMLElement>('[role="tab"]')
                    [nextIndex]?.focus()
                }
              }}
              className={cn(
                "group/tab relative flex h-full min-w-0 w-full cursor-pointer select-none items-center gap-2 border-r px-3 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                active
                  ? "bg-background text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary"
                  : "text-muted-foreground hover:bg-sidebar-accent"
              )}
            >
              {tab.ref.kind === "conversation" ? (
                <ConversationStatusDot
                  attention={tab.awaiting}
                  title={
                    tab.awaiting
                      ? tSidebar(`statusAwaiting.${tab.awaiting}`)
                      : undefined
                  }
                  status={
                    tab.status ?? (tab.running ? "in_progress" : undefined)
                  }
                />
              ) : (
                <File className="size-3.5 shrink-0" />
              )}
              <span className="flex min-w-0 flex-1 flex-col leading-tight">
                <span
                  className={cn(
                    "truncate",
                    active && "font-medium",
                    tab.isPinned === false && "italic"
                  )}
                >
                  {tab.title}
                </span>
                <span className="truncate text-muted-foreground">
                  {tab.machineName}
                </span>
              </span>
              {tab.dirty && (
                <span className="size-1.5 shrink-0 rounded-full bg-primary" />
              )}
              <button
                type="button"
                aria-label={`${t("close")} · ${tab.title}`}
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-md hover:bg-foreground/10 focus-visible:opacity-100 focus-visible:pointer-events-auto",
                  active
                    ? "opacity-100"
                    : "opacity-0 pointer-events-none group-hover/tab:opacity-100 group-hover/tab:pointer-events-auto"
                )}
                onClick={(event) => {
                  event.stopPropagation()
                  onClose(tab.ref)
                }}
              >
                <X className="size-3" />
              </button>
            </div>
          )
          return (
            <div
              key={JSON.stringify([key, generationOf?.(tab.ref.backendKey)])}
              data-tab-item
              data-tab-id={key}
              data-active={active ? "true" : undefined}
              className="w-44 min-w-32 shrink"
            >
              <ContextMenu>
                <ContextMenuTrigger asChild>{trigger}</ContextMenuTrigger>
                <ContextMenuContent>
                  <ContextMenuItem onSelect={() => onClose(tab.ref)}>
                    {menu("close")}
                  </ContextMenuItem>
                  <ContextMenuItem
                    disabled={tabs.length < 2}
                    onSelect={() => {
                      for (const other of tabs)
                        if (windowResourceKey(other.ref) !== key)
                          onClose(other.ref)
                      // Closing the active conversation can switch its pane.
                      onSelect(tab.ref)
                    }}
                  >
                    {menu("closeOthers")}
                  </ContextMenuItem>
                  <ContextMenuItem
                    onSelect={() => {
                      for (const other of tabs) onClose(other.ref)
                    }}
                  >
                    {menu("closeAll")}
                  </ContextMenuItem>
                  {renderTabActions?.(tab.ref)}
                </ContextMenuContent>
              </ContextMenu>
            </div>
          )
        })}
      </div>
      <div className="flex min-w-fit flex-1 items-center">
        <button
          type="button"
          disabled={!onNewConversation}
          onClick={() => onNewConversation?.()}
          className={cn(STRIP_ICON_BTN, "ml-1.5 mr-0.5 disabled:opacity-50")}
          aria-label={tTabs("newConversation")}
          title={tTabs("newConversation")}
        >
          <SquarePen className="size-3.5" />
        </button>
        <div ref={onTabAddMenuHost} className="flex items-stretch" />
        <div data-tauri-drag-region className="h-full min-w-10 flex-1" />
        {onToggleMaximized && (
          <button
            type="button"
            onClick={onToggleMaximized}
            className={cn(
              STRIP_ICON_BTN,
              "mr-1.5",
              paneMaximized && "text-primary"
            )}
            aria-label={tTabs(paneMaximized ? "restore" : "maximize")}
            title={tTabs(paneMaximized ? "restore" : "maximize")}
          >
            {paneMaximized ? (
              <Minimize2 className="size-3.5" />
            ) : (
              <Maximize2 className="size-3.5" />
            )}
          </button>
        )}
      </div>
    </div>
  )
}
