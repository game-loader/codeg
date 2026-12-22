"use client"

import { useEffect } from "react"

import { useOverlayHostHidden } from "@/components/ui/overlay-host-hidden"
import { useWindowAttention } from "@/hooks/use-window-attention"
import { useBackendApi } from "@/contexts/backend-client-context"
import { useBackendStores } from "@/contexts/backend-stores-selection-context"
import { useWorkspaceRuntimeVisibility } from "@/contexts/workspace-runtime-visibility-context"
import type { BackendApi } from "@/lib/backend/types"
import { useAppWorkspaceStore as standaloneWorkspace } from "@/stores/app-workspace-store"

// A retained backend can share conversation IDs with every other machine.
// Forget the watermarks when its client is retired.
let reports = new WeakMap<BackendApi, Map<number, number>>()

function reportSeen(api: BackendApi, conversationId: number, seen: number) {
  let reported = reports.get(api)
  if (!reported) {
    reported = new Map()
    reports.set(api, reported)
  }
  const last = reported.get(conversationId)
  if (last != null && last >= seen) return
  reported.set(conversationId, seen)
  api.markConversationRead(conversationId, seen).catch((e) => {
    // Let the next look try again.
    if (reported.get(conversationId) === seen) reported.delete(conversationId)
    console.error("[read] mark conversation read failed", e)
  })
}

/** Test seam: forget what was reported. */
export function __resetReportedReadsForTests() {
  reports = new WeakMap()
}

/**
 * Marks a conversation read while it is seen. Rendered by a host next to a
 * conversation view it shows — the desktop detail panel for each tab on
 * screen, the phone's conversation screen — and only while shown; renders
 * nothing.
 *
 * Seen = mounted (the host shows it), nothing covers it (`useOverlayHostHidden`
 * — the workspace hidden, the files pane maximized, the phone's other pane)
 * and the window has the user's attention (`useWindowAttention`). What it reports is the `turn_ended_at` of the turn
 * on screen, never "now": a turn that ends after the window lost focus stays
 * unread, and the backend clamps and only moves the watermark forward.
 */
export function ConversationReadMarker({
  conversationId,
}: {
  conversationId: number
}) {
  const api = useBackendApi()
  const { workspace: useAppWorkspaceStore } = useBackendStores({
    workspace: standaloneWorkspace,
  })
  const { visible } = useWorkspaceRuntimeVisibility()
  const covered = useOverlayHostHidden()
  const attending = useWindowAttention() && visible && !covered
  // The `turn_ended_at` of the turn on screen while it is unread, else null:
  // one lookup, and a primitive, so the marker re-renders only when that
  // changes.
  const unreadTurnEndedAt = useAppWorkspaceStore((s) => {
    const row = s.conversations.find((c) => c.id === conversationId)
    const ended = row?.turn_ended_at ?? null
    if (ended == null) return null
    const readThrough = row?.read_through_at ?? null
    return readThrough != null && readThrough >= ended ? null : ended
  })

  useEffect(() => {
    if (!attending || unreadTurnEndedAt == null) return
    reportSeen(api, conversationId, unreadTurnEndedAt)
  }, [api, attending, conversationId, unreadTurnEndedAt])

  return null
}
