"use client"

import { useEffect, useState } from "react"

import { useOptionalBackendClient } from "@/contexts/backend-client-context"
import type { BackendClient } from "@/lib/backend/types"
import { readServerVersionStrict } from "@/lib/updater"

/** The personal assistant API first shipped in 0.49.0. */
export function supportsAssistantWorkspace(version: string | null): boolean {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(-[^+]+)?(?:\+.+)?$/.exec(version ?? "")
  if (!match) return false
  const [, major, minor, patch, prerelease] = match
  return (
    Number(major) > 0 ||
    Number(minor) > 49 ||
    (Number(minor) === 49 && (Number(patch) > 0 || !prerelease))
  )
}

export type AssistantAvailability =
  | "checking"
  | "supported"
  | "unsupported"
  | "unreachable"

export function useAssistantAvailabilityStatus(
  retry = 0
): AssistantAvailability {
  const client = useOptionalBackendClient()
  const [result, setResult] = useState<{
    client: BackendClient
    availability: AssistantAvailability
  }>()
  useEffect(() => {
    if (!client || client.key === "local") return
    let revision = 0
    const probe = async () => {
      const current = ++revision
      try {
        const version = await readServerVersionStrict(client.platform)
        if (current === revision) {
          setResult({
            client,
            availability: supportsAssistantWorkspace(version)
              ? "supported"
              : "unsupported",
          })
        }
      } catch {
        if (current === revision)
          setResult((before) =>
            before?.client === client && before.availability === "supported"
              ? before
              : { client, availability: "unreachable" }
          )
      }
    }
    const off = client.platform.onTransportReady(() => void probe())
    void probe()
    return () => {
      revision++
      off?.()
    }
  }, [client, retry])
  if (!client || client.key === "local") return "supported"
  return result?.client === client ? result.availability : "checking"
}

export function useAssistantAvailability(): boolean {
  return useAssistantAvailabilityStatus() === "supported"
}
