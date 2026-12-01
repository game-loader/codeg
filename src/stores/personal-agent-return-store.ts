"use client"

/**
 * The way back to the activity (7.6): the owner left it for a row's card,
 * session or work, from the drawer that closed to show it. The page it led
 * to says so at its top — "from the activity · N more wait on you · back"
 * — until they go back, go somewhere else, ten minutes pass, or nothing
 * waits on them any more.
 */

import { createStore } from "zustand"

import { useOptionalBackendClient } from "@/contexts/backend-client-context"
import type { BackendClient } from "@/lib/backend/types"

/** How long the way back is offered. */
export const RETURN_MAX_MS = 10 * 60_000

export interface ReturnFrom {
  /** The assistant whose activity it was (`null`: the primary's). */
  bot: number | null
  /** When they left it (epoch ms). */
  at: number
}

function createActivityReturn() {
  const store = createStore<{ from: ReturnFrom | null }>(() => ({ from: null }))
  return {
    store,
    markReturn(bot: number | null) {
      store.setState({ from: { bot, at: Date.now() } })
    },
    clearReturn() {
      if (store.getState().from != null) store.setState({ from: null })
    },
  }
}

const standalone = createActivityReturn()
const byClient = new WeakMap<BackendClient, typeof standalone>()

export function activityReturnFor(client: BackendClient | null) {
  if (!client) return standalone
  let runtime = byClient.get(client)
  if (!runtime) {
    runtime = createActivityReturn()
    byClient.set(client, runtime)
  }
  return runtime
}

export function useActivityReturn() {
  return activityReturnFor(useOptionalBackendClient())
}

/** Whether `from` is still to offer at `now`. */
export function returnStands(from: ReturnFrom | null, now: number): boolean {
  return from != null && now - from.at < RETURN_MAX_MS
}
