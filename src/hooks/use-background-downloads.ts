"use client"

import { useSyncExternalStore } from "react"

const KEY = "codeg:workspace-downloads:background"
const CHANGED = "codeg:background-downloads-changed"
let fallback: boolean | undefined

function read() {
  if (fallback !== undefined) return fallback
  try {
    return localStorage.getItem(KEY) === "true"
  } catch {
    return false
  }
}

function subscribe(notify: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) {
      fallback = undefined
      notify()
    }
  }
  window.addEventListener("storage", onStorage)
  window.addEventListener(CHANGED, notify)
  return () => {
    window.removeEventListener("storage", onStorage)
    window.removeEventListener(CHANGED, notify)
  }
}

export function setBackgroundDownloads(enabled: boolean) {
  try {
    localStorage.setItem(KEY, String(enabled))
    fallback = undefined
  } catch {
    fallback = enabled
  }
  window.dispatchEvent(new Event(CHANGED))
}

/** The settings window and every workspace share this device preference. */
export function useBackgroundDownloads() {
  return useSyncExternalStore(subscribe, read, () => false)
}
