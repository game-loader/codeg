"use client"

import { useTranslations } from "next-intl"
import {
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
} from "@/components/ui/context-menu"
import type { BackendRuntime } from "@/lib/backend/runtime"
import type { WindowResourceRef } from "@/lib/backend/window-layout"
import { leafIds } from "@/lib/tab-group-layout"
import { groupOfTab } from "@/stores/tab-store"

/** Split and layout actions belong to the conversation's runtime. */
export function RuntimeTabActions({
  runtime,
  resource,
}: {
  runtime: BackendRuntime
  resource: WindowResourceRef
}) {
  const t = useTranslations("Folder.tabs")
  const store = runtime.stores.tabs
  const tabs = store((state) => state.tabs)
  const groupOf = store((state) => state.groupOf)
  const groupLayout = store((state) => state.groupLayout)
  const groupSelection = store((state) => state.groupSelection)
  const tileByGroup = store((state) => state.tileByGroup)
  const tab = tabs.find((tab) => tab.id === resource.id)
  const groupId = groupOfTab(groupOf, groupLayout, resource.id)
  const leaves = leafIds(groupLayout)
  const moveTargets = leaves
    .map((id, index) => ({
      groupId: id,
      index: index + 1,
      title: tabs.find((tab) => tab.id === groupSelection[id])?.title,
    }))
    .filter((target) => target.groupId !== groupId)
  const canMove = tab?.conversationId != null
  const canSplitMove =
    canMove &&
    tabs.filter((tab) => groupOfTab(groupOf, groupLayout, tab.id) === groupId)
      .length >= 2

  const isCurrent = () =>
    runtime.isCurrent() && resource.backendKey === runtime.client.key
  const act = (action: (state: ReturnType<typeof store.getState>) => void) => {
    if (!isCurrent()) return
    const state = store.getState()
    if (state.tabs.some((tab) => tab.id === resource.id)) action(state)
  }
  const actOnGroup = (
    action: (state: ReturnType<typeof store.getState>, id: string) => void
  ) =>
    act((state) =>
      action(state, groupOfTab(state.groupOf, state.groupLayout, resource.id))
    )
  return (
    <>
      <ContextMenuSeparator />
      <ContextMenuItem
        onSelect={() =>
          act((s) => s.splitTab(resource.id, "right", { move: false }))
        }
      >
        {t("splitRight")}
      </ContextMenuItem>
      <ContextMenuItem
        onSelect={() =>
          act((s) => s.splitTab(resource.id, "down", { move: false }))
        }
      >
        {t("splitDown")}
      </ContextMenuItem>
      <ContextMenuItem
        disabled={!canSplitMove}
        onSelect={() =>
          act((s) => s.splitTab(resource.id, "right", { move: true }))
        }
      >
        {t("splitAndMoveRight")}
      </ContextMenuItem>
      <ContextMenuItem
        disabled={!canSplitMove}
        onSelect={() =>
          act((s) => s.splitTab(resource.id, "down", { move: true }))
        }
      >
        {t("splitAndMoveDown")}
      </ContextMenuItem>
      {leaves.length > 1 && (
        <>
          {canMove &&
            (moveTargets.length === 1 ? (
              <ContextMenuItem
                onSelect={() =>
                  act((s) =>
                    s.moveTabToGroup(resource.id, moveTargets[0].groupId)
                  )
                }
              >
                {t("moveToOppositeGroup")}
              </ContextMenuItem>
            ) : (
              <ContextMenuSub>
                <ContextMenuSubTrigger>
                  {t("moveToGroup")}
                </ContextMenuSubTrigger>
                <ContextMenuSubContent>
                  {moveTargets.map((target) => (
                    <ContextMenuItem
                      key={target.groupId}
                      onSelect={() =>
                        act((s) =>
                          s.moveTabToGroup(resource.id, target.groupId)
                        )
                      }
                    >
                      <span className="shrink-0">
                        {t("groupLabel", { index: target.index })}
                      </span>
                      {target.title && (
                        <span className="max-w-40 truncate text-muted-foreground">
                          {target.title}
                        </span>
                      )}
                    </ContextMenuItem>
                  ))}
                </ContextMenuSubContent>
              </ContextMenuSub>
            ))}
          <ContextMenuItem
            onSelect={() => actOnGroup((s, id) => s.toggleGroupOrientation(id))}
          >
            {t("changeSplitterOrientation")}
          </ContextMenuItem>
          <ContextMenuItem
            onSelect={() => actOnGroup((s, id) => s.dissolveGroup(id))}
          >
            {t("unsplit")}
          </ContextMenuItem>
          {moveTargets.length >= 2 && (
            <ContextMenuItem onSelect={() => act((s) => s.unsplitAll())}>
              {t("unsplitAll")}
            </ContextMenuItem>
          )}
        </>
      )}
      <ContextMenuSeparator />
      <ContextMenuItem
        onSelect={() => actOnGroup((s, id) => s.toggleGroupTile(id))}
      >
        {tileByGroup[groupId] ? t("untileDisplay") : t("tileDisplay")}
      </ContextMenuItem>
    </>
  )
}
