"use client"

import { useTranslations } from "next-intl"
import {
  Columns2,
  Ellipsis,
  GitBranch,
  Laptop,
  Server,
  SquarePen,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import type { ProjectSetup } from "@/lib/backend/project-catalog"
import { canAccessHost, type BackendDescriptor } from "@/lib/backend/registry"
import type { BackendKey } from "@/lib/backend/types"
import type { CatalogRowActions } from "./project-session-list"

export function ProjectLocations({
  setups,
  hosts,
  focusedHost,
  activeFolderId,
  ...actions
}: CatalogRowActions & {
  setups: readonly ProjectSetup[]
  hosts: readonly BackendDescriptor[]
  focusedHost: BackendKey
  activeFolderId?: number | null
}) {
  const t = useTranslations("MultiHost")
  return (
    <ul className="mb-1 ml-2 border-l pl-2" aria-label={t("executionLocation")}>
      {setups.map((setup) => {
        const host = hosts.find((h) => h.key === setup.backendKey)
        if (!host) return null
        const connected = canAccessHost(host)
        return [setup.folder, ...setup.children].map((folder) => {
          const active =
            host.key === focusedHost && folder.id === activeFolderId
          const Icon = folder.parent_id
            ? GitBranch
            : host.key === "local"
              ? Laptop
              : Server
          const location = [host.name, folder.git_branch, folder.path]
            .filter(Boolean)
            .join(" · ")
          return (
            <li
              key={JSON.stringify([
                host.key,
                setup.generation,
                folder.id,
                folder.path,
              ])}
              data-location-host={host.key}
              data-location-path={folder.path}
              className={cn(
                "flex min-w-0 items-center gap-0.5 rounded-md px-1 hover:bg-sidebar-accent",
                active && "bg-sidebar-accent"
              )}
            >
              <button
                type="button"
                title={location}
                disabled={!connected}
                aria-current={active ? "location" : undefined}
                className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left disabled:opacity-60"
                onClick={() =>
                  actions.onOpenFolder(host.key, folder, setup.generation)
                }
              >
                <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="flex min-w-0 flex-col text-[13px] leading-snug">
                  <span className="truncate font-medium">{host.name}</span>
                  <span className="truncate text-muted-foreground">
                    {connected
                      ? [folder.git_branch, folder.path]
                          .filter(Boolean)
                          .join(" · ")
                      : t(host.status)}
                  </span>
                </span>
              </button>
              {actions.onNewSession && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-7"
                  disabled={!connected}
                  aria-label={t("newSession")}
                  aria-description={location}
                  title={t("newSession") + " · " + location}
                  onClick={() =>
                    actions.onNewSession?.(host.key, folder, setup.generation)
                  }
                >
                  <SquarePen className="size-3.5" />
                </Button>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    disabled={!connected}
                    aria-label={t("locationActions")}
                    aria-description={location}
                    title={t("locationActions") + " · " + location}
                  >
                    <Ellipsis className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuLabel>{location}</DropdownMenuLabel>
                  <DropdownMenuItem
                    onSelect={() =>
                      actions.onOpenFolder(host.key, folder, setup.generation)
                    }
                  >
                    {t("openFolder")}
                  </DropdownMenuItem>
                  {actions.onNewSession && host.key !== focusedHost && (
                    <DropdownMenuItem
                      onSelect={() =>
                        actions.onNewSession?.(
                          host.key,
                          folder,
                          setup.generation,
                          true
                        )
                      }
                    >
                      <Columns2 /> {t("newSessionBeside")}
                    </DropdownMenuItem>
                  )}
                  {(["files", "git", "terminal"] as const).map((tool) => (
                    <DropdownMenuItem
                      key={tool}
                      onSelect={() =>
                        actions.onLocationTool?.(
                          host.key,
                          folder,
                          setup.generation,
                          tool
                        )
                      }
                    >
                      {t(tool)}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() =>
                      actions.onWorktrees(
                        host.key,
                        setup.folder,
                        setup.generation
                      )
                    }
                  >
                    {t("manageWorktrees")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          )
        })
      })}
    </ul>
  )
}
