"use client"
import { useTranslations } from "next-intl"
import { ChevronDown, ChevronRight, CopyPlus, FolderGit2 } from "lucide-react"
import { canAccessHost, type BackendDescriptor } from "@/lib/backend/registry"
import type { BackendKey } from "@/lib/backend/types"
import { projectCatalog } from "@/lib/backend/project-catalog"
import type { CatalogRowActions } from "./project-session-list"
import { ProjectLocations } from "./project-location-menu"
import {
  projectHistory,
  DEFAULT_HISTORY_OPTIONS,
  type HistoryOptions,
} from "@/lib/backend/project-history"
import type { HostFolderCatalog } from "./multi-host-sidebar"

export function MultiHostProjects({
  hosts,
  catalogs,
  focusedHost,
  onCloneProject,
  collapsed,
  onToggle,
  options = DEFAULT_HISTORY_OPTIONS,
  ...actions
}: CatalogRowActions & {
  hosts: readonly BackendDescriptor[]
  catalogs: ReadonlyMap<BackendKey, HostFolderCatalog>
  focusedHost: BackendKey
  onCloneProject?(host: BackendDescriptor, url: string): void
  collapsed: readonly string[]
  onToggle(key: string): void
  options?: HistoryOptions
}) {
  const t = useTranslations("MultiHost")
  const projects = projectCatalog(hosts, catalogs)
  return (
    <div className="mb-3">
      {projects.length === 0 && (
        <p className="p-2 text-xs text-muted-foreground">
          {t(
            [...catalogs.values()].some((c) => c.loading) ? "loading" : "empty"
          )}
        </p>
      )}
      {projects.map((project) => {
        const machines = new Set(
          project.setups.map((setup) => setup.backendKey)
        )
        const destination = hosts.find(
          (host) => !machines.has(host.key) && canAccessHost(host)
        )
        return (
          <section
            key={project.key}
            className="border-b border-sidebar-border/60 py-1 last:border-0"
            data-project-key={project.key}
          >
            <div className="flex items-center">
              <button
                type="button"
                className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-1 py-2 text-left text-sm font-semibold hover:bg-sidebar-accent"
                aria-expanded={!collapsed.includes(project.key)}
                onClick={() => onToggle(project.key)}
              >
                {collapsed.includes(project.key) ? (
                  <ChevronRight className="size-3.5" />
                ) : (
                  <ChevronDown className="size-3.5" />
                )}
                <FolderGit2 className="size-4 shrink-0 text-muted-foreground" />
                <span className="truncate" title={project.name}>
                  {project.name}
                </span>
              </button>
              {destination && project.cloneUrl && onCloneProject && (
                <button
                  type="button"
                  aria-label={t("cloneElsewhere")}
                  title={t("cloneElsewhere")}
                  className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
                  onClick={() => onCloneProject(destination, project.cloneUrl!)}
                >
                  <CopyPlus className="size-3.5" />
                </button>
              )}
            </div>
            {!collapsed.includes(project.key) && (
              <>
                <ProjectLocations
                  focusedHost={focusedHost}
                  activeFolderId={catalogs.get(focusedHost)?.activeFolderId}
                  setups={project.setups}
                  hosts={hosts}
                  {...actions}
                />
                {projectHistory(project.setups, catalogs, options).map(
                  (session) => (
                    <div
                      key={session.key}
                      data-session-owner={session.backendKey}
                    >
                      {actions.renderSession?.(session) ?? (
                        <button
                          type="button"
                          className="w-full text-left text-xs py-1"
                          onClick={() =>
                            actions.onOpenConversation?.(
                              session.backendKey,
                              session.folder,
                              session.conversation,
                              session.generation
                            )
                          }
                        >
                          {session.conversation.title || t("untitledSession")}
                          <span className="block text-muted-foreground">
                            {
                              hosts.find((h) => h.key === session.backendKey)
                                ?.name
                            }{" "}
                            · {session.folder?.path}
                          </span>
                        </button>
                      )}
                    </div>
                  )
                )}
                {project.setups.map((setup) => {
                  const catalog = catalogs.get(setup.backendKey)
                  return (
                    <div
                      key={`${setup.backendKey}:${setup.folder.id}`}
                      data-history-owner={setup.backendKey}
                    >
                      {catalog?.historyLoading && (
                        <p
                          role="status"
                          className="text-xs text-muted-foreground"
                        >
                          {hosts.find((h) => h.key === setup.backendKey)?.name}{" "}
                          · {t("historyLoading")}
                        </p>
                      )}
                      {catalog?.historyError && (
                        <div role="alert">
                          <button
                            type="button"
                            className="text-xs text-destructive"
                            onClick={() =>
                              actions.onRetry?.(
                                setup.backendKey,
                                setup.generation
                              )
                            }
                          >
                            {catalog.historyError} · {t("retry")}
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </>
            )}
          </section>
        )
      })}
    </div>
  )
}
