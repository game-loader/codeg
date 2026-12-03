"use client"

import { useId } from "react"
import { useTranslations } from "next-intl"
import { UserRoundStar } from "@/components/icons/user-round-star"
import { Button } from "@/components/ui/button"
import type { BackendDescriptor } from "@/lib/backend/registry"
import type { BackendKey } from "@/lib/backend/types"
import type { AssistantAvailability } from "./use-assistant-availability"

export const ASSISTANT_HOME_KEY = "codeg:shared-assistant-home"
export const ASSISTANT_LAST_VIEW_KEY = "codeg:shared-assistant-last-view"

export interface AssistantHome {
  key: BackendKey
  baseUrl: string | null
  name?: string
}

export function readAssistantHome(): AssistantHome {
  const local = { key: "local", baseUrl: null } as const
  try {
    const home = JSON.parse(localStorage.getItem(ASSISTANT_HOME_KEY) ?? "null")
    if (
      typeof home?.key === "string" &&
      /^remote:\d+$/.test(home.key) &&
      typeof home.baseUrl === "string"
    ) {
      return {
        key: home.key,
        baseUrl: home.baseUrl,
        name: typeof home.name === "string" ? home.name : undefined,
      }
    }
  } catch {
    // The default still works when storage is unavailable.
  }
  return local
}

export function saveAssistantHome({ key, baseUrl, name }: AssistantHome): void {
  try {
    localStorage.setItem(
      ASSISTANT_HOME_KEY,
      JSON.stringify({ key, baseUrl, name })
    )
  } catch {
    // The current window can still use the selection.
  }
}

/** An edited endpoint must be chosen again before it can serve as home. */
export function assistantHomeHost(
  home: AssistantHome,
  hosts: readonly BackendDescriptor[]
) {
  return hosts.find(
    (host) => host.key === home.key && host.baseUrl === home.baseUrl
  )
}

export function assistantHomeStatus(
  host: BackendDescriptor | undefined,
  availability: AssistantAvailability | undefined,
  connectionsLoaded: boolean,
  loadFailed: boolean
) {
  if (!host)
    return connectionsLoaded
      ? "missing"
      : loadFailed
        ? "unreachable"
        : "checking"
  if (host.status === "offline" || host.status === "unauthorized")
    return host.status
  if (availability === "unreachable") return availability
  if (host.status === "connecting") return "checking"
  return availability ?? "checking"
}

export function SharedAssistantHomePicker({
  home,
  host,
  hosts,
  status,
  onChange,
  onOpen,
  onRetry,
}: {
  home: AssistantHome
  host: BackendDescriptor | undefined
  hosts: readonly BackendDescriptor[]
  status: ReturnType<typeof assistantHomeStatus>
  onChange(host: BackendDescriptor): void
  onOpen(): void
  onRetry(): void
}) {
  const t = useTranslations("MultiHost")
  const id = useId()
  const name = host?.name ?? home.name ?? home.key
  return (
    <div className="px-1 pb-1">
      <div className="flex items-center gap-1.5">
        <Button
          size="sm"
          variant="ghost"
          className="shrink-0 px-1.5"
          onClick={onOpen}
        >
          <UserRoundStar aria-hidden="true" />
          {t("assistantOpen")}
        </Button>
        <select
          aria-label={t("assistantHome")}
          aria-describedby={status !== "supported" ? id : undefined}
          title={t("assistantHome")}
          className="h-7 min-w-0 flex-1 truncate rounded border bg-background px-1.5 text-[0.8125rem]"
          value={host?.key ?? ""}
          onChange={(event) => {
            const next = hosts.find((entry) => entry.key === event.target.value)
            if (next) onChange(next)
          }}
        >
          {!host && (
            <option value="" disabled>
              {name}
            </option>
          )}
          {hosts.map((entry) => (
            <option key={entry.key} value={entry.key}>
              {entry.name}
            </option>
          ))}
        </select>
      </div>
      {status !== "supported" && (
        <div className="px-1 text-[0.8125rem] text-muted-foreground">
          <p id={id} role="status">
            {t(`assistantStatus.${status}`, { name })}
          </p>
          {(status === "offline" ||
            status === "unauthorized" ||
            status === "unreachable") && (
            <Button
              size="sm"
              variant="link"
              className="h-auto px-0"
              onClick={onRetry}
            >
              {t("refresh")}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
