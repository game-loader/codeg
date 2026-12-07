"use client"

import { useTranslations } from "next-intl"
import {
  ChevronDown,
  ChevronRight,
  FolderOpen,
  Github,
  Monitor,
  Plus,
  RefreshCw,
  Server,
  Settings2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { canAccessHost, type BackendDescriptor } from "@/lib/backend/registry"
import type { BackendKey } from "@/lib/backend/types"
import type {
  DbConversationSummary,
  FolderDetail,
  RepositoryProjectIdentityEntry,
} from "@/lib/types"
import {
  ProjectSetupRows,
  type CatalogRowActions,
} from "./project-session-list"
import { MultiHostProjects } from "./multi-host-projects"
import {
  readCatalogPreferences,
  saveCatalogPreferences,
  type CatalogPreferences,
} from "@/lib/backend/window-layout"
import { useEffect, useMemo, useState } from "react"
import type { ReactNode } from "react"
import {
  UnifiedHistoryControls,
  UnifiedTagFilterBar,
  UnifiedTagFilterButton,
} from "./unified-sidebar-controls"
import {
  DEFAULT_HISTORY_OPTIONS,
  projectHistory,
  pruneOwnedTagFilter,
  sortOwnedSessions,
  type HostTagCatalog,
  type HistoryOptions,
  type OwnedProjectSession,
  type OwnedTagFilter,
} from "@/lib/backend/project-history"
import { projectCatalog } from "@/lib/backend/project-catalog"
import {
  loadNavItemVisibility,
  loadShowCompleted,
  loadShowRecent,
  loadShowWorktrees,
  loadSortMode,
  saveNavItemVisibility,
  saveShowCompleted,
  saveShowRecent,
  saveShowWorktrees,
  saveSortMode,
  type SidebarNavItemVisibility,
  type SidebarSectionOrder,
  DEFAULT_SECTION_ORDER,
  loadSectionOrder,
  moveSectionInOrder,
  saveSectionOrder,
} from "@/lib/sidebar-view-mode-storage"

export interface HostFolderCatalog extends HostTagCatalog {
  folders: readonly FolderDetail[]
  loading: boolean
  generation?: number
  identities?: ReadonlyMap<number, RepositoryProjectIdentityEntry>
  identityLoading?: boolean
  identityUnavailable?: boolean
  identityUnsupported?: boolean
  conversations?: readonly DbConversationSummary[]
  historyLoading?: boolean
  historyError?: string | null
  activeFolderId?: number | null
}

export interface MultiHostSidebarProps extends CatalogRowActions {
  hosts: readonly BackendDescriptor[]
  catalogs: ReadonlyMap<BackendKey, HostFolderCatalog>
  focusedHost: BackendKey
  collapsed: readonly BackendKey[]
  onToggleHost(key: BackendKey): void
  onSelectHost(key: BackendKey): void
  onAddRepository(key: BackendKey, generation: number): void
  /** Adds a project without a machine row to start from; the dialog picks one. */
  onAddProject?(): void
  /** A machine or a known GitHub project may supply the starting values. */
  onCloneProject?(host?: BackendDescriptor, url?: string): void
  onRefresh(key: BackendKey, generation: number): void
  onManageConnections(): void
  renderNavigation?(items: SidebarNavItemVisibility): ReactNode
  onAssistantsHost?(host: HTMLDivElement | null): void
  assistantHomeKey?: BackendKey
  assistantControls?: ReactNode
}

/** Numeric folder IDs only have meaning inside their containing machine. */
export function MultiHostSidebar({
  hosts,
  catalogs,
  focusedHost,
  collapsed,
  onToggleHost,
  onSelectHost,
  onOpenFolder,
  onAddRepository,
  onAddProject,
  onCloneProject,
  onWorktrees,
  onNewSession,
  onOpenConversation,
  onRetry,
  onRefresh,
  onManageConnections,
  renderNavigation,
  onAssistantsHost,
  assistantHomeKey,
  assistantControls,
  renderSession,
  onLocationTool,
}: MultiHostSidebarProps) {
  const t = useTranslations("MultiHost")
  const [preferences, setPreferences] = useState<CatalogPreferences>({
    mode: "projects",
    collapsedProjects: [],
  })
  const [preferencesLoaded, setPreferencesLoaded] = useState(false)
  const [options, setOptions] = useState<HistoryOptions>(
    DEFAULT_HISTORY_OPTIONS
  )
  // Numeric tag IDs are intentionally never loaded from ambient preferences.
  const [rawTagFilter, setRawTagFilter] = useState<OwnedTagFilter | null>(null)
  const tagFilter = useMemo(
    () => pruneOwnedTagFilter(rawTagFilter, hosts, catalogs),
    [rawTagFilter, hosts, catalogs]
  )
  useEffect(() => {
    // Forget deleted definitions permanently, even if a later load is pending.
    if (tagFilter !== rawTagFilter) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRawTagFilter(tagFilter)
    }
  }, [tagFilter, rawTagFilter])
  const historyOptions = useMemo(
    () => ({ ...options, tagFilter }),
    [options, tagFilter]
  )
  const [navItems, setNavItems] = useState<SidebarNavItemVisibility>({})
  const [showRecent, setShowRecent] = useState(true)
  const [recentCollapsed, setRecentCollapsed] = useState(false)
  const [sectionOrder, setSectionOrder] = useState<SidebarSectionOrder>(
    DEFAULT_SECTION_ORDER
  )
  useEffect(() => {
    const hasPreference = (key: string) => {
      try {
        return localStorage.getItem(key) !== null
      } catch {
        return false
      }
    }
    // Match static-export markup before hydrating optional device preferences.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreferences(readCatalogPreferences())
    setOptions({
      showCompleted: !hasPreference("workspace:sidebar-show-completed")
        ? true
        : loadShowCompleted(),
      showWorktrees: loadShowWorktrees(),
      sortMode: !hasPreference("workspace:sidebar-sort-mode")
        ? "updated"
        : loadSortMode(),
    })
    setNavItems(loadNavItemVisibility())
    setShowRecent(loadShowRecent())
    setSectionOrder(loadSectionOrder())
    setPreferencesLoaded(true)
  }, [])
  useEffect(() => {
    if (preferencesLoaded) saveCatalogPreferences(preferences)
  }, [preferences, preferencesLoaded])
  const actions = {
    onOpenFolder,
    onWorktrees,
    onNewSession,
    onOpenConversation,
    onRetry,
    renderSession,
    onLocationTool,
  }
  const projects = projectCatalog(hosts, catalogs)
  const recent = sortOwnedSessions(
    projects.flatMap((project) =>
      projectHistory(project.setups, catalogs, historyOptions)
    ),
    historyOptions
  ).slice(0, 10)
  const renderHistory = (sessions: OwnedProjectSession[]) =>
    sessions.map((session) => (
      <div key={session.key}>
        {renderSession?.(session) ?? (
          <button
            type="button"
            className="w-full text-left text-xs py-1"
            onClick={() =>
              onOpenConversation?.(
                session.backendKey,
                session.folder,
                session.conversation,
                session.generation
              )
            }
          >
            {session.conversation.title || t("untitledSession")}
          </button>
        )}
      </div>
    ))
  const allCollapsed =
    (!showRecent || recent.length === 0 || recentCollapsed) &&
    (preferences.mode === "machines"
      ? hosts.every((h) => collapsed.includes(h.key))
      : projects.every((p) => preferences.collapsedProjects.includes(p.key)))
  return (
    <aside className="flex h-full w-72 max-w-[85vw] shrink-0 flex-col overflow-y-auto border-r bg-sidebar text-sidebar-foreground max-sm:absolute max-sm:inset-y-0 max-sm:left-0 max-sm:z-50 max-sm:shadow-xl">
      <div className="flex shrink-0 items-center gap-2 px-3 pb-2 pt-3">
        <div
          className="grid flex-1 grid-cols-2 rounded-lg bg-muted p-0.5"
          role="group"
          aria-label={t("catalogView")}
        >
          {(["projects", "machines"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={preferences.mode === mode}
              className={cn(
                "rounded-md px-2 py-1 text-[13px] font-medium",
                preferences.mode === mode
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
              onClick={() => setPreferences((value) => ({ ...value, mode }))}
            >
              {t(mode)}
            </button>
          ))}
        </div>
        <Button
          size="icon"
          variant="ghost"
          className="size-7"
          aria-label={t("manageConnections")}
          title={t("manageConnections")}
          onClick={onManageConnections}
        >
          <Settings2 className="size-4" />
        </Button>
      </div>
      {(onCloneProject || onAddProject) && (
        <div className="flex shrink-0 items-center gap-1 px-3 pb-2.5">
          {onCloneProject && (
            <Button
              size="sm"
              className="min-w-0 flex-1 gap-1.5 px-2 text-[13px]"
              onClick={() => onCloneProject()}
            >
              <Github className="size-4" />
              {t("cloneProject")}
            </Button>
          )}
          {onAddProject && (
            <Button
              size="sm"
              variant="outline"
              className="min-w-0 gap-1 px-2 text-[13px]"
              aria-label={t("addProject")}
              title={t("openProjectFolder")}
              onClick={onAddProject}
            >
              <FolderOpen className="size-4" />
              {t("openFolder")}
            </Button>
          )}
        </div>
      )}
      {renderNavigation?.(navItems)}
      <UnifiedHistoryControls
        options={options}
        tagFilterControls={
          <UnifiedTagFilterButton
            hosts={hosts}
            catalogs={catalogs}
            focusedHost={focusedHost}
            selection={tagFilter}
            onChange={setRawTagFilter}
          />
        }
        onOptions={(value) => {
          setOptions(value)
          saveShowCompleted(value.showCompleted)
          saveShowWorktrees(value.showWorktrees)
          saveSortMode(value.sortMode)
        }}
        navItems={navItems}
        onNavItems={(value) => {
          setNavItems(value)
          saveNavItemVisibility(value)
        }}
        showRecent={showRecent}
        onShowRecent={(value) => {
          setShowRecent(value)
          saveShowRecent(value)
        }}
        onCollapse={() => {
          const collapse = !allCollapsed
          setPreferences((value) => ({
            ...value,
            collapsedProjects: collapse ? projects.map((p) => p.key) : [],
          }))
          setRecentCollapsed(collapse)
          if (preferences.mode === "machines")
            for (const host of hosts)
              if (collapsed.includes(host.key) !== collapse)
                onToggleHost(host.key)
        }}
        sectionOrder={sectionOrder}
        onMoveSection={(id, delta) => {
          const next = moveSectionInOrder(sectionOrder, id, delta)
          setSectionOrder(next)
          saveSectionOrder(next)
        }}
        allCollapsed={allCollapsed}
        onLocate={() => {
          // Locating must reveal the selected conversation even when filtered.
          setRawTagFilter(null)
          setPreferences((value) => ({
            ...value,
            mode: "projects",
            collapsedProjects: [],
          }))
          setRecentCollapsed(false)
          requestAnimationFrame(() =>
            document
              .querySelector(
                `aside [data-session-owner="${focusedHost}"][data-session-selected="true"]`
              )
              ?.scrollIntoView?.({ block: "nearest" })
          )
        }}
      />
      <UnifiedTagFilterBar
        hosts={hosts}
        catalogs={catalogs}
        selection={tagFilter}
        onChange={setRawTagFilter}
      />
      <div className="flex flex-col px-3 pb-3">
        {(onAssistantsHost || assistantControls) && (
          <div style={{ order: sectionOrder.indexOf("assistants") }}>
            {assistantControls}
            <div
              ref={onAssistantsHost}
              data-backend-key={assistantHomeKey ?? focusedHost}
            />
          </div>
        )}
        <div style={{ order: sectionOrder.indexOf("folders") }}>
          {preferences.mode === "projects" && (
            <MultiHostProjects
              hosts={hosts}
              catalogs={catalogs}
              focusedHost={focusedHost}
              onCloneProject={onCloneProject}
              options={historyOptions}
              collapsed={preferences.collapsedProjects}
              onToggle={(key) =>
                setPreferences((value) => ({
                  ...value,
                  collapsedProjects: value.collapsedProjects.includes(key)
                    ? value.collapsedProjects.filter((k) => k !== key)
                    : [...value.collapsedProjects, key],
                }))
              }
              {...actions}
            />
          )}
        </div>
        {showRecent && recent.length > 0 && (
          <section
            style={{ order: sectionOrder.indexOf("recent") }}
            data-history-section="recent"
          >
            <button
              type="button"
              className="py-2 text-sm font-medium"
              aria-expanded={!recentCollapsed}
              onClick={() => setRecentCollapsed((value) => !value)}
            >
              {t("recentSessions")}
            </button>
            {!recentCollapsed && renderHistory(recent)}
          </section>
        )}
        {/* Machine groups belong to the Machines view only; Projects mode
            already lists every machine's projects in its own section. */}
        {preferences.mode === "machines" &&
          hosts.map((host) => {
            const candidate = catalogs.get(host.key)
            const catalog =
              candidate?.generation === undefined ||
              candidate.generation === host.generation
                ? candidate
                : undefined
            const folders = catalog?.folders ?? []
            const roots = folders.filter(
              (folder) =>
                folder.kind !== "chat" &&
                (!folder.parent_id ||
                  !folders.some((parent) => parent.id === folder.parent_id))
            )
            const isCollapsed = collapsed.includes(host.key)
            return (
              <section
                key={host.key}
                style={{
                  order: sectionOrder.indexOf("folders"),
                }}
                className="mb-2"
                data-backend-key={host.key}
              >
                <div
                  className={cn(
                    "flex items-center rounded-md px-1",
                    host.key === focusedHost && "bg-sidebar-accent"
                  )}
                >
                  <button
                    type="button"
                    className="p-1"
                    aria-expanded={!isCollapsed}
                    aria-label={host.name}
                    onClick={() => onToggleHost(host.key)}
                  >
                    {isCollapsed ? (
                      <ChevronRight className="size-3.5" />
                    ) : (
                      <ChevronDown className="size-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-1.5 py-2 text-left"
                    onClick={() => onSelectHost(host.key)}
                  >
                    {host.key === "local" ? (
                      <Monitor className="size-4 shrink-0" />
                    ) : (
                      <Server className="size-4 shrink-0" />
                    )}
                    <span className="truncate text-sm font-medium">
                      {host.name}
                    </span>
                  </button>
                  {onCloneProject ? (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-7"
                          disabled={!canAccessHost(host)}
                          aria-label={t("addRepository")}
                          title={t("addRepository")}
                        >
                          <Plus className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onSelect={() => onCloneProject(host)}>
                          <Github />
                          {t("cloneProject")}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() =>
                            onAddRepository(host.key, host.generation)
                          }
                        >
                          <FolderOpen />
                          {t("openProjectFolder")}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ) : (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-7"
                      aria-label={t("addRepository")}
                      onClick={() => onAddRepository(host.key, host.generation)}
                    >
                      <Plus className="size-4" />
                    </Button>
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-6"
                    aria-label={t("refresh")}
                    onClick={() => onRefresh(host.key, host.generation)}
                  >
                    <RefreshCw
                      className={cn(
                        "size-3.5",
                        (catalog?.loading || catalog?.identityLoading) &&
                          "animate-spin"
                      )}
                    />
                  </Button>
                </div>
                <p
                  className={cn(
                    "mb-1 ml-7 text-xs",
                    host.status === "unauthorized" || host.status === "offline"
                      ? "text-destructive"
                      : "text-muted-foreground"
                  )}
                  title={host.error ?? host.baseUrl ?? undefined}
                >
                  {t(host.status)}
                </p>
                {catalog?.identityUnsupported && (
                  <p className="ml-7 text-xs text-muted-foreground">
                    {t("identityUpgrade")}
                  </p>
                )}
                {catalog?.identityUnavailable &&
                  !catalog.identityUnsupported && (
                    <p className="ml-7 text-xs text-muted-foreground">
                      {t("identityUnavailable")}
                    </p>
                  )}
                {!isCollapsed && (
                  <div className="ml-3 border-l pl-2">
                    {catalog?.loading && roots.length === 0 && (
                      <p className="p-2 text-xs text-muted-foreground">
                        {t("loading")}
                      </p>
                    )}
                    {!catalog?.loading && roots.length === 0 && (
                      <p className="p-2 text-xs text-muted-foreground">
                        {t("empty")}
                      </p>
                    )}
                    {roots.map((folder) => (
                      <ProjectSetupRows
                        key={`${host.generation}:${folder.id}:${folder.path}`}
                        setup={{
                          backendKey: host.key,
                          generation: host.generation,
                          folder,
                          children: folders.filter(
                            (child) =>
                              child.parent_id === folder.id &&
                              child.kind !== "chat"
                          ),
                        }}
                        hostName={host.name}
                        options={historyOptions}
                        conversations={catalog?.conversations}
                        historyLoading={catalog?.historyLoading}
                        historyError={catalog?.historyError}
                        {...actions}
                      />
                    ))}
                  </div>
                )}
              </section>
            )
          })}
      </div>
    </aside>
  )
}
