"use client"

import { createContext, useContext, type ReactNode } from "react"
import { useTranslations } from "next-intl"
import { ArrowUpRight, FolderGit2, Github, Laptop, Server } from "lucide-react"
import { Button } from "@/components/ui/button"
import { canAccessHost, type BackendDescriptor } from "@/lib/backend/registry"
import { projectCatalog } from "@/lib/backend/project-catalog"
import type { BackendKey } from "@/lib/backend/types"
import type { HostFolderCatalog } from "./multi-host-sidebar"
import type { CatalogRowActions } from "./project-session-list"

const WindowProjectContext = createContext<{
  start: ReactNode
  newSession(): void
} | null>(null)
export const WindowProjectProvider = WindowProjectContext.Provider
export function useWindowProjects() {
  return useContext(WindowProjectContext)
}

export function ProjectStart({
  hosts,
  catalogs,
  hostKey,
  onNewSession,
  onClone,
  onOpen,
}: {
  hosts: readonly BackendDescriptor[]
  catalogs: ReadonlyMap<BackendKey, HostFolderCatalog>
  hostKey: BackendKey
  onNewSession: NonNullable<CatalogRowActions["onNewSession"]>
  onClone(): void
  onOpen(): void
}) {
  const t = useTranslations("MultiHost")
  const projects = projectCatalog(hosts, catalogs)
  const sortedHosts = [...hosts].sort(
    (a, b) => Number(b.key === hostKey) - Number(a.key === hostKey)
  )
  return (
    <div className="h-full min-h-0 overflow-y-auto px-5 sm:px-8">
      <div className="mx-auto max-w-2xl pb-10 pt-8 sm:pt-[clamp(2rem,9vh,6rem)]">
        <h1 className="text-2xl font-semibold tracking-tight">
          {t("startProjectSession")}
        </h1>
        {projects.length > 0 && (
          <p className="mt-1.5 text-sm text-muted-foreground">
            {t("chooseCopy")}
          </p>
        )}
        <div className="mt-6 divide-y border-y empty:hidden">
          {projects.map((project) => (
            <section key={project.key} className="py-3">
              <h2 className="mb-1.5 flex items-center gap-2 text-sm font-semibold">
                <FolderGit2 className="size-4 text-muted-foreground" />
                <span className="truncate" title={project.name}>
                  {project.name}
                </span>
              </h2>
              {sortedHosts.flatMap((host) =>
                project.setups
                  .filter((setup) => setup.backendKey === host.key)
                  .flatMap((setup) =>
                    [setup.folder, ...setup.children].map((folder) => (
                      <button
                        type="button"
                        key={JSON.stringify([
                          host.key,
                          setup.generation,
                          folder.id,
                          folder.path,
                        ])}
                        disabled={!canAccessHost(host)}
                        title={folder.path}
                        onClick={() =>
                          onNewSession(host.key, folder, setup.generation)
                        }
                        className="group flex w-full min-w-0 gap-3 items-center rounded-md px-2 py-2.5 text-left text-[13px] hover:bg-accent focus-visible:bg-accent disabled:opacity-50"
                      >
                        {host.key === "local" ? (
                          <Laptop className="size-4 shrink-0 text-muted-foreground" />
                        ) : (
                          <Server className="size-4 shrink-0 text-muted-foreground" />
                        )}
                        <span className="w-1/3 shrink-0 truncate font-medium">
                          {host.name}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-muted-foreground">
                          {[folder.git_branch, folder.path]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                        <ArrowUpRight className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
                      </button>
                    ))
                  )
              )}
            </section>
          ))}
        </div>
        {projects.length === 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={onClone}>
              <Github />
              {t("cloneProject")}
            </Button>
            <Button variant="ghost" size="sm" onClick={onOpen}>
              {t("openFolder")}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
