import type { CallOptions } from "./transport/types"
import { isRelayEmbedded } from "./relay/embedded"
import { shellUpload, type ShellUploadRequest } from "./relay/shell-upload"
import { openAppPath, opensAppPagesInPlace } from "./relay/open-app-path"
import { openInMobileSettings } from "./mobile-settings-opener"
import type {
  SrnAccountState,
  SrnAccountSummary,
  SrnCheckTrigger,
  SrnSignOutResult,
} from "./srn-account/types"
import {
  admittedOrThrow,
  feedbackItemOrThrow,
  permissionAnswerOrThrow,
  readFeedbackOutcome,
  readPermissionSettlement,
  readPromptOutcome,
} from "./extensions/acp-compat"
import {
  getActiveRemoteConnectionId,
  getActiveRemoteTransportConfig,
  getShellTransport,
  getTransport,
  isDesktop as runtimeIsDesktop,
  getServerBaseUrl,
} from "./transport"
import { isRemoteConfigurationChanged } from "./transport/remote-errors"
import { trackWorkspaceDownload } from "./workspace-downloads"

import {
  codegAuthHeaders,
  getCodegToken,
  unauthorizedSource,
  type UnauthorizedSource,
} from "./transport/web-auth"

import { notifyWebUnauthorized } from "./transport/web-connection-store"

import { getCurrentEffectiveAppLocale } from "./i18n"

import {
  DEFAULT_FORGE_COMMENT_PAGE_SIZE,
  DEFAULT_FORGE_FILES_PAGE_SIZE,
  DEFAULT_FORGE_PAGE_SIZE,
} from "./forge-list-prefs"

import { TurnBusyError, isTurnInProgressRejection } from "./turn-busy"

import { asRewindRefusedError } from "./rewind-refused"
import { asConversationMovedError } from "./conversation-moved"
import { rankFileMatches } from "./file-search-match"
import { randomUUID } from "./utils"
import { withUploadedImageReferences } from "./uploaded-image-reference"

import type { FolderThemeColor } from "./theme-presets"

import type { FollowUpIntent } from "./task-follow-up"

import type {
  AgentType,
  CliAccessStatus,
  CliToolStatus,
  AssistantInfo,
  CardClick,
  MessageCheck,
  AskAnswerOutcome,
  AskPlanDecision,
  ConversationTarget,
  DispatchInfo,
  DispatchMode,
  ItemActResult,
  ItemInfo,
  PersonalAgentDraft,
  PersonalAgentFile,
  PersonalAgentInfo,
  PersonalAgentSnapshot,
  PersonalAgentApplied,
  PersonalAgentOutputDoc,
  RosterAct,
  RosterEntry,
  StepLine,
  BotCreateDraft,
  BotDeleteOptions,
  BotImpact,
  BotMade,
  PersonalAgentSettingChange,
  PersonalAgentPresence,
  ProposalRule,
  ProposalRuleView,
  PersonalAgentHistoryResults,
  PersonalAgentHistoryScope,
  PersonalAgentGrades,
  PersonalAgentHistoryStatus,
  PersonalAgentProfile,
  PersonalAgentProfileOp,
  PersonalAgentToday,
  PersonalAgentActivity,
  Routine,
  RoutineAction,
  RoutineDraft,
  RoutineRun,
  PersonalAgentMeetProject,
  PersonalAgentChoicePick,
  PersonalAgentStats,
  TimelineChanges,
  TimelineCursor,
  TimelinePage,
  ThreadView,
  TimelineRow,
  StopReply,
  ForgeAutoScanReport,
  ForgeAutoStatus,
  ForgeApproveResult,
  ConversationOutline,
  CommitMessageSettings,
  GeneratedCommitMessage,
  GeneratedPrText,
  PrTextSettings,
  AgentDelegationDefaults,
  AgentOptionsSnapshot,
  Automation,
  AutomationRun,
  AutomationDraft,
  DeepSeekCatalogModel,
  DeepSeekModelCatalog,
  DeepSeekProviderRoute,
  DeepSeekProviderRoutes,
  ForgeChangeDetail,
  ForgeCheckSummaryList,
  ForgeChangedFileList,
  ForgeComment,
  ForgeCreateResult,
  ForgeCommentList,
  ForgeIdentity,
  ForgeIssueList,
  ForgeIssueRow,
  ForgeIssuesCreateResult,
  ForgeIssuesTaskDraftInput,
  ForgeLabelList,
  ForgeMergeMethod,
  ForgeMergeOptions,
  ForgePanelSettings,
  ForgeRemote,
  ForgeImage,
  ForgeSettingsStore,
  ForgeSort,
  ForgeStateAction,
  ForgeTab,
  ForgeTaskDraftInput,
  ForgeTaskLink,
  WorkTask,
  WorkTaskChangedFile,
  WorkTaskConfig,
  WorkTaskDraft,
  WorkTaskEvent,
  WorkTaskFolderSettings,
  WorkTaskGuideDelivery,
  WorkTaskTemplate,
  WorkTaskUncommittedFile,
  ConversationSummary,
  ConversationDetail,
  ConversationTurnsPage,
  DbConversationDetail,
  FolderInfo,
  AgentStats,
  SidebarData,
  ConnectionInfo,
  ConversationConnectionInfo,
  LiveSessionSnapshot,
  FeedbackItem,
  FeedbackSubmitOutcome,
  PermissionSettlement,
  PromptHandle,
  PromptOriginal,
  PromptReroute,
  PromptSendOutcome,
  QuestionAnswer,
  PlanApprovalAnswer,
  AcpAgentInfo,
  AcpAgentStatus,
  AgentLatestRelease,
  AgentDiagnosticsReport,
  GrokStructuredConfig,
  CodexSandboxStructuredConfig,
  CursorStructuredConfig,
  CursorAuthStatus,
  CursorModelsResult,
  QoderAuthStatus,
  CodexModelInfo,
  CodexCatalogLookup,
  CodexCatalogRequest,
  CodexPlanPreview,
  ProviderModelList,
  ProviderModelsRequest,
  CodexCatalogStatus,
  CodexEndpointCatalogView,
  AgentSkillScope,
  AgentSkillLayout,
  AgentSkillItem,
  AgentSkillsListResult,
  AgentSkillContent,
  ExpertListItem,
  ExpertInstallStatus,
  LinkOp,
  LinkOpResult,
  ScienceListItem,
  CustomSkillItem,
  CustomDeleteResult,
  CustomImportResult,
  FolderHistoryEntry,
  FolderDetail,
  RepositoryProjectIdentityEntry,
  FolderGroupDetail,
  ConversationBranchTag,
  ConversationTagDetail,
  SidebarLayoutEntry,
  FolderLinkDetail,
  FolderLinkPlan,
  FolderLinkRequestItem,
  CanvasBoard,
  CanvasBoardSummary,
  CanvasMutation,
  CanvasNode,
  CanvasNodeKind,
  CanvasNodeMovePayload,
  CanvasSnapshot,
  CreateChatConversationResult,
  CreateChatDirResult,
  WorktreeResolution,
  GitWorktreeRemoval,
  DbConversationSummary,
  InboxSummary,
  MoveConversationsResult,
  ImportResult,
  ImportSelectedResult,
  ScanResult,
  SelectedSessionKey,
  OpenedTab,
  OpenedTabsSnapshot,
  SaveTabsOutcome,
  GitBlobBase64,
  GitStatusEntry,
  GitBranchList,
  GitHeadInfo,
  GitPullResult,
  GitPushResult,
  GitPushInfo,
  GitMergeResult,
  GitRebaseResult,
  GitResetMode,
  GitConflictFileVersions,
  GitCommitResult,
  GitRemote,
  GitStashEntry,
  PreflightResult,
  FolderCommand,
  TerminalInfo,
  TerminalSnapshot,
  PromptInputBlock,
  FileTreeNode,
  WorkspaceFileEntry,
  DirectoryEntry,
  DirectoryItem,
  UploadAttachmentResult,
  FilePreviewContent,
  FileEditContent,
  FileSaveResult,
  WorkspaceSnapshotResponse,
  GitLogResult,
  GitLogFileChange,
  AvailableTerminalShells,
  SystemLanguageSettings,
  SystemProxySettings,
  CloseRequestPayload,
  CloseWindowBehavior,
  SystemCloseBehaviorSettingsView,
  SystemRenderingSettings,
  SystemAutostartSettings,
  SystemTerminalSettings,
  LogSettings,
  LogSettingsView,
  LogRecord,
  LogFileInfo,
  GitCredentials,
  GitDetectResult,
  PackageManagerInfo,
  HyperframesSkillAgent,
  GitSettings,
  GitHubAccountsSettings,
  GitHubTokenValidation,
  McpAppType,
  LocalMcpScan,
  LocalMcpServer,
  McpMarketplaceProvider,
  McpMarketplaceItem,
  McpMarketplaceServerDetail,
  ChatChannelInfo,
  ChannelStatusInfo,
  ChatChannelMessageLog,
  WebhookConfig,
  ProviderEndpoint,
  ProviderModelEntry,
  ProviderProtocol,
  ModelProviderInfo,
  UpdateModelProviderResult,
  OpencodePluginList,
  OpenCodeCatalogProvider,
  OpenCodeConnectKeyRequest,
  OpenCodeCredentialChange,
  OpenCodeIntegration,
  QuickMessage,
  OfficecliInfo,
  OfficecliSkill,
  SkillSyncReport,
  TokenUsageFacets,
  TokenUsageFilter,
  TokenUsageReport,
  TokenUsageSyncResult,
  TokenUsageSyncStatus,
  UsageLimitsSettings,
  UsageLimitsSnapshot,
} from "./types"

/**
 * Drop inline image bytes from blocks whose bytes already live server-side.
 *
 * Web / remote-workspace mode uploads each composed image through
 * `/upload_attachment` and keeps the base64 ONLY for the local thumbnail /
 * optimistic bubble / queue-edit restore; the sent block carries an empty
 * payload plus the uploaded file's `file://` uri, and the backend re-inlines
 * the bytes right before dispatch (`acp::prompt_hydration`). Without this
 * strip, a couple of screenshots of base64 in the `/acp_prompt` JSON body
 * would blow axum's 2 MiB `DefaultBodyLimit` and 413 the send.
 *
 * `shouldStrip` is false on a local desktop workspace (Tauri IPC has no body
 * limit, and an image there is never uploaded to be hydrated back), so those
 * blocks pass through byte-identical. Under `shouldStrip`, a `file://` uri on an image
 * block can only have come from an upload — every web/remote attach path
 * routes through `/upload_attachment` first — so uri presence is the marker.
 * Pure; exported for tests.
 */
export function stripUploadedImagePayloads(
  blocks: PromptInputBlock[],
  shouldStrip: boolean
): PromptInputBlock[] {
  if (!shouldStrip) return blocks
  return withUploadedImageReferences(blocks).map((block) => {
    if (
      block.type === "image" &&
      block.data.length > 0 &&
      block.uri?.startsWith("file://")
    ) {
      return { ...block, data: "" }
    }
    if (
      block.type === "resource" &&
      typeof block.blob === "string" &&
      block.blob.length > 0 &&
      (block.mime_type?.startsWith("image/") ?? false) &&
      block.uri.startsWith("file://")
    ) {
      return { ...block, blob: "" }
    }
    return block
  })
}

/** An edited message's rewind target, riding on its own prompt: the backend
 *  cuts the agent's session back to just before the message it replaces and
 *  admits the prompt in the same step ("edit and resend", claude-agent-acp
 *  0.112.0 / codex-acp 2.12.0; see `crate::acp::rewind`). The message is
 *  named by the agent's id for it and checked by its text. */
export interface PromptRewindTarget {
  agentMessageId: string
  text: string
}

/** What {@link createAskConversation} created, and where. */
export interface CreateAskConversationResult {
  conversationId: number
  folderId: number
  /** The conversation the ask was filed under — for an ask asked from another
   *  ask, that ask's own main conversation, not the one passed in. */
  parentConversationId: number
}

/** A provider binding as `acp_update_agent_env` takes it: the provider, the
 *  format to talk it in (the agent's first one it serves when null), and the
 *  agent's own model value for it. */
export interface ProviderBindingArgs {
  modelProviderId: number
  modelProviderProtocol: ProviderProtocol | null
  modelProviderModel: string | null
}

export interface ModelProviderInput {
  name: string
  apiKey: string
  endpoints: ProviderEndpoint[]
  models?: ProviderModelEntry[]
  presetId?: string | null
}

/** What merging a watched pull request from the activity came to. */
export interface PrMergeOutcome {
  outcome:
    | "merging"
    | "merged"
    | "failed"
    | "asked"
    | "refused"
    | "unread"
    | "changed"
  notice_id?: number
  why?: string
}

/** What the owner can answer on a native card. */
export type NoticeAction =
  | "accept"
  | "dismiss"
  | "undo"
  | `undo:${number}`
  | `stop:${number}`
  | "unwatch"
  | "done"
  | "snooze:15m"
  | "snooze:1h"
  | "snooze:tomorrow"
  | "hand_over"
  // [Hand again] on the activity (6.5): a reminder handed over before,
  // whose assistant's turn on it is over.
  | "hand_again"
  | `accept:${string}`
  | "skip"
  | "hand"
  | "next"
  | "revise"
  | "recheck"
  | "retry"
  | "resume"
  // codeg's proposal rule cards (6.7): their next steps, and "don't suggest
  // these" on any suggestion.
  | "mute"
  | "check"
  | "remind"
  | "open"
  | "summary"
  | "close"
  // A watched pull request's card (7.4): have its task fix it, hand it the
  // feedback.
  | "fix"
  | "forward"
  | "rebase"
  // The weekly review's questions (6.6): show changes first; hide or (once
  // the page deleted it) delete an idle work assistant.
  | "ask_first"
  | "hide"
  | "delete"
  // A plan's card (7.6): start (or go on), stop, end; a step confirmed or
  // canceled; a change taken back (`undo:<change>`).
  | "start"
  | "stop"
  | "cancel"
  | `confirm:${number}`
  | `cancel_step:${number}`
  // A tidy-up's or a process skill's card (7.7, 7.8): a draft applied (or
  // let go with "dismiss"), a skill turned off or on (and "delete").
  | "apply"
  | "disable"
  | "enable"

export interface ForkResult {
  forkedSessionId: string
  originalSessionId: string
  siblingConversationId: number
}

/** One built-in model's thinking capability, as pi's own registry reports it. */
export interface PiModelCapability {
  provider: string
  id: string
  reasoning: boolean
  thinkingLevelMap: Record<string, string | null>
}

/**
 * Whether pi answered the catalog query, and if not, why — `models` is empty
 * unless this is `ok`. An `ok` list covers only providers pi has credentials for.
 */
export type PiCatalogStatus =
  | "ok"
  | "not_found"
  | "relative_path"
  | "failed"
  | "timed_out"

export interface PiModelCatalog {
  status: PiCatalogStatus
  models: PiModelCapability[]
}

/** One repo-shipped pi resource that only loads once the workspace is trusted. */
export type PiProjectResource = {
  path: string
  /** Display kind, e.g. `.pi/extensions`, `.agents/skills`. */
  kind: string
  /**
   * True when loading it means running repo-controlled code at pi startup
   * (`.pi/extensions` modules, `.pi/settings.json` project packages) rather than
   * just feeding pi repo-controlled text.
   */
  executesCode: boolean
}

export type PiProjectTrustState = {
  workspace: string
  resources: PiProjectResource[]
  /** `null` ⇒ nobody has decided, so pi leaves the resources unloaded. */
  decision: boolean | null
  /** Deciding directory — may be an ancestor of `workspace`. */
  decidedAt: string | null
  trustFile: string
  /**
   * Whether the user has confirmed this folder's grant in codeg. A trusted but
   * unacknowledged folder is one an older build auto-trusted without asking, so
   * the backend refuses to launch pi there until it is answered.
   */
  acknowledged: boolean
}

/**
 * Step one of a browser-free Antigravity sign-in. Mirrors
 * `AntigravityLoginStart` in src-tauri/src/acp/antigravity_login.rs.
 * `agy acp --login` always asks for consent, so there is always a link.
 */
export type AntigravityLoginStart = {
  /** Opaque id for this attempt; pass it back to finish/cancel. */
  handle: string
  /** The Google consent URL — open it in any browser, on any machine. */
  authUrl: string
  /**
   * Where the browser lands after consent. The CLI asks the user to paste
   * that address (or the code) back, so the panel shows it as the expected
   * next step.
   */
  redirectUri: string
  methodId: string
  /** codeg ends the waiting sign-in after this many seconds. */
  expiresInSecs: number
}

/** Step two's answer. Mirrors `AntigravityLoginOutcome` in the same file. */
export type AntigravityLoginOutcome = {
  signedIn: boolean
  /** The agent's own words when it refused; `null` on success. */
  message: string | null
  /**
   * Whether the same link still works. True only when codeg rejected the paste
   * itself — the CLI never saw it, so the consent already given is still good
   * and only the paste needs fixing. False once the code went out:
   * `agy acp --login` consumes it and exits.
   */
  retryable: boolean
}

/** One decision recorded in pi's `trust.json`. */
export type PiTrustEntry = {
  path: string
  trusted: boolean
}

// ---------------------------------------------------------------------------
// Custom ACP agents — agents the user registers from ACP registry information
// instead of ones codeg ships hand-written support for.
// ---------------------------------------------------------------------------

/** One platform's binary release inside a custom agent's distribution spec. */
export interface CustomAgentBinarySpec {
  archive: string
  cmd?: string
  args?: string[]
  env?: Record<string, string>
  sha256?: string
}

export interface CustomAgentPackageSpec {
  package: string
  args?: string[]
  env?: Record<string, string>
  /** Console-script name the package installs; derived when omitted. */
  cmd?: string
  nodeRequired?: string
  uvRequired?: string
  python?: string
}

/**
 * A custom agent's launch spec — byte-for-byte the ACP registry's
 * `distribution` object, so a registry entry can be pasted verbatim.
 */
export interface CustomAgentSpec {
  npx?: CustomAgentPackageSpec
  uvx?: CustomAgentPackageSpec
  binary?: Record<string, CustomAgentBinarySpec>
}

export type CustomDistributionKind = "npx" | "uvx" | "binary"

export interface CustomAgentInfo {
  registryId: string
  /** `custom:<registryId>` — pass this wherever an `AgentType` is expected. */
  agentType: AgentType
  name: string
  description: string
  version: string
  distributionKind: string
  spec: CustomAgentSpec
  iconUrl: string | null
  /**
   * User declaration that the agent reads the shared `.agents/skills` store;
   * with `skillsDir`, gates the skills matrices.
   */
  skillsSharedStore: boolean
  /** The agent's own skills directory (absolute), when declared. */
  skillsDir: string | null
  /**
   * "registry" | "manual". Every whole-definition re-save must send it back,
   * or the definition's provenance would reset.
   */
  source: string
  /** Optional command that prints the locally installed version. */
  versionProbe: string | null
  /**
   * User declaration that the agent accepts MCP servers on the ACP wire —
   * for a custom agent, codeg's built-in codeg-mcp companion. Off means the
   * connection is made without it, for agents that fail `session/new` when
   * any server is sent.
   */
  supportsMcp: boolean
  /** False when the definition cannot launch here (e.g. no build for this OS). */
  launchable: boolean
  problem: string | null
}

/** One entry of the public ACP registry, annotated for the picker. */
export interface RegistryCatalogAgent {
  registryId: string
  name: string
  description: string
  version: string | null
  iconUrl: string | null
  website: string | null
  repository: string | null
  license: string | null
  distributionKinds: string[]
  /** codeg already ships hand-written support for this agent. */
  builtin: boolean
  /** Already registered as a custom agent. */
  installed: boolean
  supportedOnPlatform: boolean
  spec: CustomAgentSpec
}

// --- Close window behavior ---

/**
 * Emitted when a close press needs an answer. Addressed to `main`, but the
 * Tauri transport subscribes with `EventTarget::Any`, so every webview sharing
 * the root layout still receives it — `CloseRequestDialog` gates on the window
 * label rather than trusting the target.
 */
export const CLOSE_REQUEST_EVENT = "app://close-request"

// --- Logging ---

/** Live-tail channel: one event per appended log record. */
export const LOG_APPENDED_EVENT = "logs://appended"

/** Cross-window broadcast announcing a log-level change. */
export const LOG_SETTINGS_CHANGED_EVENT = "log-settings://changed"

/**
 * How many `openAppWindow` calls are still waiting on each window name. Two
 * clicks on the same action are handed the very same reserved window, so a
 * failure may only tear it down once nothing else is still racing for it.
 */
const appWindowReservations = new Map<string, number>()

// ─── Conversation canvas ───

/** Input for `canvasCreateNode`. Binding fields are kind-specific (validated
 *  server-side): folder → folderId, group → folderGroupId, agent → agentType,
 *  conversation → conversationId; custom starts empty; note uses content;
 *  file and terminal use path. */
export interface CreateCanvasNodeInput {
  kind: CanvasNodeKind
  folderId?: number
  folderGroupId?: number
  agentType?: string
  conversationId?: number
  title?: string
  content?: string
  /** file → the document's absolute path; terminal → its working directory.
   *  Required for those two kinds, rejected for the rest. */
  path?: string
  color?: string
  /** Pinned grid axes (regions only); omitted / 0 = auto. */
  gridColumns?: number
  gridRows?: number
  x: number
  y: number
  width: number
  height: number
}

/** Field-by-field patch: absent = untouched, empty string clears a nullable
 *  text field. `memberAdd` / `memberRemove` are atomic server-side list ops
 *  (custom regions only). */
export interface CanvasNodePatchInput {
  title?: string
  content?: string
  color?: string
  collapsed?: boolean
  /** Pinned grid axes; regions only (a non-region patch is rejected). 0 = auto. */
  gridColumns?: number
  gridRows?: number
  x?: number
  y?: number
  width?: number
  height?: number
  memberAdd?: number
  memberRemove?: number
}

/** Input for `canvasGroupIntoRegion` — every "collect these conversations"
 *  gesture: box-select → new region, a pinned card dragged into a custom
 *  region, and two cards dropped onto each other. */
export interface GroupIntoRegionInput {
  /** Existing custom region to merge into. Omit to create a new one from the
   *  geometry below (which is then ignored — the frame is already placed). */
  targetRegionId?: number
  title?: string
  color?: string
  /** Conversations to seed the region with; duplicates collapse server-side. */
  memberIds: number[]
  /** Pinned cards the selection swallowed, deleted in the same transaction.
   *  Ids that aren't pinned cards are ignored, not rejected. */
  consumeNodeIds: number[]
  gridColumns?: number
  gridRows?: number
  /** Where a NEW region goes — all four together, or none at all when merging
   *  into an existing frame. A half-specified frame is rejected rather than
   *  silently placed. */
  x?: number
  y?: number
  width?: number
  height?: number
}

/** What the gesture actually committed — the region plus the pins that were
 *  really deleted (raced ids dropped), mirroring the `grouped` event payload. */
export interface GroupIntoRegionResult {
  node: CanvasNode
  deletedIds: number[]
}

/** Input for `canvasCreateBoard`. Every field optional — an unnamed board is
 *  a real board, titled "Untitled canvas" by the client. */
export interface CreateCanvasBoardInput {
  name?: string
  description?: string
  color?: string
}

/** Field-by-field board patch: absent = untouched, empty string clears. */
export interface CanvasBoardPatchInput {
  name?: string
  description?: string
  color?: string
}

/**
 * The Settings window's pages a caller can open by name. MCP, Skills and Skill
 * packs are not among them: they are sections of the workspace's Harness page
 * (`useOpenHarness`). Kept in step with `resolve_settings_route`
 * (`commands/windows.rs`) and the web `open_settings_window`
 * (`web/handlers/folders.rs`), where a name they do not know lands on
 * Appearance.
 */
export type SettingsSection =
  | "general"
  | "appearance"
  | "agents"
  | "collaboration"
  | "browser"
  | "computer-use"
  | "voice"
  | "version-control"
  | "shortcuts"
  | "system"
  | "remote-access"

interface OpenSettingsWindowOptions {
  agentType?: AgentType | null
}

export interface OpenImportSessionsWindowOptions {
  /** Folder path the picker should scroll to and preselect once the scan
   *  completes (the sidebar folder context-menu entry passes its own path). */
  focusPath?: string | null
}

// Cross-window handoff for the project launcher, which lives in its own
// window/tab and can't reach the workspace's React state directly. The
// backend upserts the folder and emits `folder://open-in-workspace` carrying
// the FolderDetail through the shared EventEmitter; the transport layer routes
// that to the right workspace window in every runtime (local Tauri bus, the
// server's WebSocket broadcaster for web, and the remote server's broadcaster
// for remote desktop), so only windows talking to this backend react. The
// workspace subscribes via WorkspaceOpenFolderListener.
export const FOLDER_OPEN_IN_WORKSPACE_EVENT = "folder://open-in-workspace"

// Client-side ceiling for a single attachment. The server's effective limit
// is configured with CODEG_UPLOAD_MAX_BYTES; keep this at the documented
// maximum so a server configured for 200M is not rejected by the web client
// before the request is sent.
export const UPLOAD_MAX_BYTES = 200 * 1024 * 1024

// i18n_key values the Rust upload layer stamps via `with_i18n` and that
// the frontend branches on. MUST stay in lockstep with the Rust
// constants `UPLOAD_I18N_KEY_TOO_LARGE` / `UPLOAD_I18N_KEY_NOT_A_FILE`
// in `src-tauri/src/app_error.rs`. If either side renames the literal,
// the Rust unit test
// `commands::remote_proxy::tests::upload_i18n_keys_have_expected_values`
// fails — that's the CI tripwire keeping the two languages aligned.
export const UPLOAD_I18N_KEY_TOO_LARGE = "errors.upload.tooLarge"

export const UPLOAD_I18N_KEY_NOT_A_FILE = "errors.upload.notAFile"

export const UPLOAD_I18N_KEY_QUOTA_EXCEEDED = "errors.upload.quotaExceeded"

// Structured error thrown by the upload functions when an attachment
// would be empty (0 bytes). Callers should recognize it and silently
// skip — attaching a zero-byte ResourceLink would be a no-op for the
// agent and a confusing chip in the UI. Modeled as a real `Error`
// subclass so it carries a proper stack trace through async pipelines
// (a bare object literal would lose that), and so existing `instanceof
// Error` catch-rendering in the UI doesn't see an undefined `message`.
//
// The `code` field is preserved for the legacy duck-type check path —
// any callers still inspecting `.code === UPLOAD_ERROR_EMPTY` continue
// to work, but new code should rely on `isEmptyAttachmentError` or
// `instanceof EmptyAttachmentError`.
export const UPLOAD_ERROR_EMPTY = "attachment_empty"

export class EmptyAttachmentError extends Error {
  readonly code = UPLOAD_ERROR_EMPTY
  readonly fileName: string

  constructor(fileName: string) {
    super(`Empty file skipped: ${fileName}`)
    this.name = "EmptyAttachmentError"
    this.fileName = fileName
  }
}

export function isEmptyAttachmentError(err: unknown): boolean {
  if (err instanceof EmptyAttachmentError) return true
  // Tolerate the older bare-object shape so anything thrown through an
  // IPC boundary (which strips the class identity) still gets caught.
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === UPLOAD_ERROR_EMPTY
  )
}

// ─── Workspace file upload / download ───
//
// Issue #179: in server mode the user has no native file dialog, so the
// file-tree context menu offers explicit upload + download actions
// against these endpoints. The local desktop build (no remote) uses OS
// dialogs instead, so these helpers throw there. A remote-desktop
// window is a Tauri runtime but its file ops must target the remote
// host — it goes through the `remote_*_workspace_*` proxy commands.

export interface UploadWorkspaceFileResult {
  path: string
  name: string
  size: number
}

export interface UploadWorkspaceFileArgs {
  rootPath: string
  targetPath: string
  file: File
  relativePath?: string | null
  signal?: AbortSignal
  /**
   * Byte-level progress callback fired on the request body as the
   * browser uploads it. `total` may equal 0 on streams where the size
   * is not pre-computable (rare for `File` objects but possible for
   * `Blob` slices) — callers should treat 0 as "unknown" rather than
   * "complete".
   */
  onProgress?: (loaded: number, total: number) => void
}

export interface RemoteWorkspaceUploadPathEntry {
  localPath: string
  relativePath?: string | null
}

export interface RemoteWorkspaceUploadPathsResult {
  transferId: string
  files: UploadWorkspaceFileResult[]
  bytes: number
}

export interface WorkspaceTransferProgress {
  transferId: string
  requestId?: string
  connectionId?: number
  windowInstanceId?: string
  ownerWindowLabel?: string
  direction: "upload" | "download"
  loaded: number
  total: number | null
  state: "running" | "done" | "cancelled" | "error"
  path?: string | null
  error?: string | null
}

export function isUploadAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError"
}

interface WorkspaceDownloadTicket {
  ticket: string
  url: string
  filename: string
  expiresAt: number
}

type WorkspaceDownloadKind = "file" | "dir"

/**
 * Sentinel return from a remote-desktop download path when the user
 * cancels the Tauri save dialog or stops a transfer. Web mode never returns this — the
 * browser owns the download manager and there's no per-call cancel.
 */
export const WORKSPACE_DOWNLOAD_CANCELLED = "cancelled" as const

export type WorkspaceDownloadResult =
  | { status: "started" }
  | { status: "done"; savedPath?: string; bytes?: number; transferId?: string }
  | { status: typeof WORKSPACE_DOWNLOAD_CANCELLED }

// ── Web Server Management ──

export interface WebServerInfo {
  port: number
  token: string
  addresses: string[]
  /** Address the listener is bound to: `0.0.0.0` (every interface, so the
   *  local network can reach it) or `127.0.0.1` (this machine only). */
  bindHost: string
}

/** Bind hosts the desktop web service can be configured with (Rust
 *  `WEB_SERVICE_HOST_CANDIDATES`); the first is the default. */
export const WEB_SERVICE_HOSTS = ["0.0.0.0", "127.0.0.1"] as const
export type WebServiceHost = (typeof WEB_SERVICE_HOSTS)[number]
export const DEFAULT_WEB_SERVICE_HOST: WebServiceHost = "0.0.0.0"

/** Broadcast whenever the desktop web service starts or stops, from any
 *  window or from auto-start. Carries only `running`; re-read the status. */
export const WEB_SERVICE_STATUS_CHANGED_EVENT = "web-service://status-changed"

export interface WebServiceConfig {
  token: string | null
  port: number | null
  /** Read only: direct access was left on, so it reopens when Codeg
   *  starts. The backend records it on every start and stop and ignores it
   *  on update (see {@link WebServiceConfigUpdate}). */
  readonly autoStart: boolean
  /** Saved bind host; `null`/absent means never chosen (the default). */
  host?: WebServiceHost | null
}

/** Direct access is switched separately from saving its configuration. */
export type WebServiceConfigUpdate = Omit<WebServiceConfig, "autoStart">

export type WebServicePortState = "free" | "occupied" | "unknown"

export interface WebServicePortProbe {
  port: number
  state: WebServicePortState
}

// ─── Delegation settings ───────────────────────────────────────────────

export interface SrnInstanceLogin {
  /** SpaceRing's authorization page, for this page to open. */
  authorizeUrl: string
}

export interface DelegationSettings {
  enabled: boolean
  depth_limit: number
  /** Per-parent byte budget (in MB) for the broker's in-memory cache of
   * completed sub-agent result text. `0` = unlimited. */
  completed_cache_max_mb: number
  /** Optional per-agent overrides applied when codeg-mcp spawns a subagent.
   * Keyed by `agent_type`. Missing entries mean "use agent defaults." */
  agent_defaults?: Partial<Record<AgentType, AgentDelegationDefaults>>
}

// ─── codeg-mcp service status ──────────────────────────────────────────

/** Headline verdict from Rust `CodegMcpServiceState`. Ordered by which problem
 * to solve first: only `stopped` is repairable from this process. */
export type CodegMcpServiceState =
  | "stopped"
  | "unavailable"
  | "disabled"
  | "running"

/** One toggleable companion tool group, named by its `--features` slug. */
export interface CodegMcpToolGroup {
  key: string
  enabled: boolean
  /** The group this one lives inside, when it lives inside one
   * (`browser_eval` inside `browser`). Sent by the backend so the two
   * surfaces that render this list cannot disagree about which switch gates
   * which. Absent for a group proper. */
  requires?: string | null
}

/** Mirror of Rust `CodegMcpServiceStatus`. */
export interface CodegMcpServiceStatus {
  state: CodegMcpServiceState
  /** Whether the broker socket answered a liveness ping just now. */
  listening: boolean
  socket_path: string
  /** Resolved `codeg-mcp` path; `null` when the lookup came up empty. */
  binary_path: string | null
  tool_groups: CodegMcpToolGroup[]
  companion_count: number
  session_count: number
  active_delegations: number
  depth_limit: number
  /** Unix millis of the bind that produced the current accept loop. */
  started_at: number | null
  last_error: string | null
  /** False in runtimes that never bound a socket — hide the start button
   * rather than offer one that can only fail. */
  can_start: boolean
}

// ─── Generative UI (the ui-render skill) ────────────────────────────────

/** Mirror of Rust `GenerativeUiSkillInfo`. */
export interface GenerativeUiSkillInfo {
  /** The skill's name: its folder, and what the user types (`/ui-render`). */
  id: string
  /** The central skill store holds a skill of that name the user made, so
   *  Codeg leaves the skill alone until it is renamed. */
  conflict: boolean
}

// ─── Live feedback settings + submit ───────────────────────────────────

/** Mirror of Rust `FeedbackSettings`. */
export interface FeedbackSettings {
  enabled: boolean
}

// ─── Ask-user-question settings ────────────────────────────────────────────

/** Mirror of Rust `QuestionSettings` (default ON). */
export interface QuestionSettings {
  enabled: boolean
}

// ─── Get-session-info settings ─────────────────────────────────────────────

/** Mirror of Rust `SessionInfoSettings` (default ON). */
export interface SessionInfoSettings {
  enabled: boolean
}

// ─── Built-in browser tools settings ───────────────────────────────────────

/** Mirror of Rust `BrowserToolsSettings` (default OFF). Whether agents get
 *  `browser_list_tabs` / `browser_snapshot` at all; which individual page they
 *  may read is a separate, per-tab decision made from the tab's own toolbar. */
export interface BrowserToolsSettings {
  enabled: boolean
  /** Whether `browser_eval` exists: an agent running its own code on a shared
   *  page. Off by default and separate from `enabled`, because everything else
   *  in the group is a named act a person sharing a tab can picture and this
   *  is not one of them. Never in force with `enabled` off — the backend drops
   *  it, so a stale `true` cannot outlive the switch above it. Even on, every
   *  individual snippet is shown to the person and approved on its own. */
  eval: boolean
}

// ─── Create-from-chat (chat authoring) settings ────────────────────────────

/** Mirror of Rust `ChatAuthoringSettings`. Both default OFF — these tools write
 * app state (and a scheduled automation goes on to spawn agents), so they are
 * opt-in rather than on like the read-only lookups. */
export interface ChatAuthoringSettings {
  automations_enabled: boolean
  work_tasks_enabled: boolean
}

// ───────────────────────────────────────────────────────────────────────────
// Backup & restore
// ───────────────────────────────────────────────────────────────────────────

export interface BackupManifestEntry {
  path: string
  size: number
  sha256: string
}

/** How badly one third-party SQLite store degraded during backup. */
export type SqliteDegradation =
  | "recoveredOnCopy"
  | "bareFileOnly"
  | "notArchived"

export interface DegradedSqlite {
  agent: string
  archivePath: string
  level: SqliteDegradation
}

export interface BackupManifest {
  formatVersion: number
  kind: string
  createdAt: string
  appVersion: string
  latestMigration: string
  runtime: string
  includesExternalTranscripts: boolean
  includesSecrets: boolean
  /** Which codeg-owned sections this archive claims to manage. */
  managedSections?: string[] | null
  /** Stores that could not be snapshotted cleanly. */
  degradedSqlite?: DegradedSqlite[]
  entries: BackupManifestEntry[]
}

export type BackupPhase =
  | "snapshotting"
  | "archiving"
  | "encrypting"
  | "decrypting"
  | "extracting"
  | "verifying"
  | "swapping"
  | "done"
  | "cancelled"
  | "error"

export interface BackupProgress {
  opId: string
  phase: BackupPhase
  processedBytes: number
  totalBytes: number | null
  currentPath?: string | null
  error?: string | null
}

export interface BackupPreview {
  encrypted: boolean
  needsPassphrase: boolean
  manifest?: BackupManifest | null
  compatible: boolean
  rejectReason?: string | null
}

/** Why an archive entry was refused outright (the live file was untouched). */
export type ExternalRefusalReason = "legacyUnprovableSqlitePair"

export interface RefusedExternal {
  archivePath: string
  targetPath: string
  reason: ExternalRefusalReason
}

export type ExternalDowngradeReason = "agentsRunning"

export interface ExternalDowngrade {
  reason: ExternalDowngradeReason
  agents: string[]
  path: string
}

export interface WorkIgnoreHand {
  dispatchId: number | null
  watchId?: number | null
  at: string | null
}

export interface StagedRestore {
  stagingDir: string
  manifest: BackupManifest
  restoredExternalPath?: string | null
  skippedConflicts: string[]
  refusedExternal?: RefusedExternal[]
  /**
   * Archive files not restored because their names can't be file names on
   * this system (a Linux backup restored on Windows), as the archive names
   * them. Absent when there were none.
   */
  skippedUnsupportedNames?: string[]
  /** Set when the requested external mode could not be honored. */
  externalDowngraded?: ExternalDowngrade | null
}

/** A pre-restore safety snapshot the user can inspect or roll back to. */
export interface SafetySnapshot {
  id: string
  path: string
  createdAt?: string | null
  sizeBytes: number
  rollbackSupported: boolean
}

/** Where (if anywhere) external agent transcripts are restored. */
export type ExternalRestoreMode =
  | { mode: "skip" }
  | { mode: "side_location" }
  | { mode: "original_locations"; on_conflict: "overwrite" | "skip_existing" }

export interface BackupExportOptions {
  includeExternalTranscripts: boolean
  passphrase?: string | null
}

// Backup create/inspect/stage can legitimately run far longer than the
// default 60s web transport timeout (large archives, encrypted decrypt,
// extract+verify). Use a very generous client bound so the UI doesn't abort
// while the backend is still working (and possibly committing a restore).
const BACKUP_LONG_CALL_TIMEOUT_MS = 60 * 60_000

export interface BackupTicketResult {
  url: string
  filename: string
  /** Stores that could not be snapshotted cleanly. The desktop path reads
   *  these off the returned manifest; the web path has no manifest, so the
   *  ticket carries them. */
  degradedSqlite: DegradedSqlite[]
}

/**
 * A decrypted archive parked under the data dir, reused by the conflict scan
 * and by staging. `sourceId` is absent when the archive is encrypted and no
 * usable passphrase was given — prompt and prepare again.
 */
export interface PreparedBackupSource {
  sourceId?: string | null
  preview: BackupPreview
}

export interface StageRestoreWebResult {
  needsRestart: boolean
  restartDelayMs: number
  staged: StagedRestore
}

export interface ExternalConflict {
  agent: string
  archivePath: string
  targetPath: string
  targetSize?: number | null
}

/** Everything the client gets to decide about a list request. The REPOSITORY
 *  is deliberately absent: the backend derives it from the folder's own remote,
 *  so there is nothing here to claim (see `commands/forge.rs`). */
export interface ForgeListQuery {
  tab: ForgeTab
  state?: "open" | "closed" | "all"
  assignedMe?: boolean
  /** Label names, ANDed by both forges. */
  labels?: string[]
  /** Free text over title and description. Treated as TEXT, not query syntax. */
  search?: string | null
  sort?: ForgeSort
  /** 1-based. Both forges paginate by offset; the backend clamps. */
  page?: number
  perPage?: number
  accountId?: string | null
}

/** Everything a COUNT may be narrowed by. No page and no order: neither can
 *  change the number, which is what lets the switcher survive a page turn
 *  without spending a request. */
export interface ForgeCountFilters {
  state?: "open" | "closed" | "all"
  assignedMe?: boolean
  labels?: string[]
  search?: string | null
  accountId?: string | null
}

/** Which item's discussion, and which page of it. As with `ForgeListQuery`,
 *  the repository is deliberately absent — the backend derives it from the
 *  folder's own remote. */
export interface ForgeCommentQuery {
  /** "issue" | "pr". Picks the COLLECTION on GitLab; GitHub serves both from
   *  its issue-comments endpoint. */
  kind: "issue" | "pr"
  /** The item's own number (`iid` on GitLab). */
  number: number
  /** 1-based; the backend clamps. */
  page?: number
  perPage?: number
  accountId?: string | null
}
import type { BackendApiBinding } from "./backend/types"
import { createAcademicApi } from "./academic"
export {
  academicSettingsGet,
  academicSettingsSet,
  academicLibrary,
  academicSelect,
  academicPaperGet,
  academicImport,
  academicPrepare,
  academicCancel,
  academicOpenTarget,
  academicBindConversation,
  academicConversationPaper,
} from "./academic"
/** A client created here keeps its backend for every request and continuation. */
/** Byte-level progress for one chat-attachment upload. */
export interface AttachmentUploadProgress {
  uploadId: string
  loaded: number
  total: number
}

/**
 * Progress handle passed down to an attachment upload.
 *
 * The web transport reports through `onProgress` straight from XHR; the
 * desktop proxy emits `attachment://upload-progress` events keyed by `id`
 * (see `remote_upload_attachment`), so the composer can render a percentage
 * for either transport. `id` is optional — callers that only need the
 * spinner can omit it.
 */
export interface AttachmentUploadReporter {
  id?: string
  onProgress?: (loaded: number, total: number) => void
}

export function createBackendApi(binding: BackendApiBinding) {
  const transport = binding.transport
  const remoteConnectionId = binding.remoteConnectionId ?? null
  const desktop = binding.desktop
  const isDesktop = () => desktop ?? runtimeIsDesktop()
  const baseUrl = (
    binding.baseUrl ??
    (typeof window !== "undefined" ? window.location.origin : "")
  ).replace(/\/+$/, "")
  const authToken =
    binding.token ?? (typeof window !== "undefined" ? getCodegToken() : "")
  const onUnauthorized =
    binding.onUnauthorized ??
    (remoteConnectionId === null
      ? (source?: UnauthorizedSource) =>
          notifyWebUnauthorized(source ?? "codeg")
      : undefined)
  const onConfigurationChanged = binding.onConfigurationChanged
  const shell = binding.shellTransport
  const shellTransport = () => shell ?? getShellTransport()
  const windowInstanceId = binding.windowInstanceId
  const configRevision = binding.configRevision

  function handleRemoteShellError(err: unknown): never {
    if (isRemoteAuthenticationFailed(err)) onUnauthorized?.()
    if (isRemoteConfigurationChanged(err)) onConfigurationChanged?.()
    throw err
  }

  async function listConversations(params?: {
    agent_type?: AgentType | null
    search?: string | null
    sort_by?: string | null
    folder_path?: string | null
  }): Promise<ConversationSummary[]> {
    return transport.call("list_conversations", {
      agentType: params?.agent_type ?? null,
      search: params?.search ?? null,
      sortBy: params?.sort_by ?? null,
      folderPath: params?.folder_path ?? null,
    })
  }

  async function getConversation(
    agentType: AgentType,
    conversationId: string
  ): Promise<ConversationDetail> {
    return transport.call("get_conversation", { agentType, conversationId })
  }

  async function listFolders(): Promise<FolderInfo[]> {
    return transport.call("list_folders")
  }

  async function getStats(): Promise<AgentStats> {
    return transport.call("get_stats")
  }

  async function getSidebarData(): Promise<SidebarData> {
    return transport.call("get_sidebar_data")
  }

  // ACP commands

  async function acpConnect(
    agentType: AgentType,
    workingDir?: string,
    sessionId?: string,
    preferredModeId?: string | null,
    preferredConfigValues?: Record<string, string> | null,
    /** The existing conversation this connect opens (a real row id). Its own
     *  stored selection then wins over the preferences above, which are only
     *  the new-conversation default (codeg#1179). */
    conversationId?: number | null
  ): Promise<string> {
    return transport.call("acp_connect", {
      agentType,
      workingDir: workingDir ?? null,
      sessionId: sessionId ?? null,
      preferredModeId: preferredModeId ?? null,
      preferredConfigValues: preferredConfigValues ?? null,
      conversationId: conversationId ?? null,
    })
  }

  async function acpSetComposerMode(
    connectionId: string,
    modeId: string | null,
    initial = false
  ): Promise<boolean> {
    return transport.call("acp_set_composer_mode", {
      connectionId,
      modeId,
      initial,
    })
  }

  async function loadDeepSeekProviderRoutes(): Promise<DeepSeekProviderRoutes> {
    return transport.call("acp_load_deepseek_provider_routes", {})
  }

  async function updateDeepSeekProviderRoutes(
    routes: DeepSeekProviderRoute[] | null
  ): Promise<void> {
    return transport.call("acp_update_deepseek_provider_routes", { routes })
  }

  async function acpPrompt(
    connectionId: string,
    blocks: PromptInputBlock[],
    folderId: number | null = null,
    conversationId: number | null = null,
    clientMessageId: string | null = null,
    rewind: PromptRewindTarget | null = null
  ): Promise<void> {
    const outcome = await acpPromptOutcome(connectionId, blocks, {
      folderId,
      conversationId,
      clientMessageId,
      rewind,
    })
    admittedOrThrow(outcome)
  }

  async function acpSetMode(
    connectionId: string,
    modeId: string
  ): Promise<void> {
    return transport.call("acp_set_mode", { connectionId, modeId })
  }

  async function acpSetConfigOption(
    connectionId: string,
    configId: string,
    valueId: string
  ): Promise<void> {
    return transport.call("acp_set_config_option", {
      connectionId,
      configId,
      valueId,
    })
  }

  /** Pause or clear the session's active Codex goal (codex-acp #293). The backend
   *  sources the sessionId from the live session, so only the connection + action
   *  are needed here. */
  async function acpGoalControl(
    connectionId: string,
    action: "pause" | "clear"
  ): Promise<void> {
    return transport.call("acp_goal_control", { connectionId, action })
  }

  async function acpCancel(connectionId: string): Promise<void> {
    return transport.call("acp_cancel", { connectionId })
  }

  async function acpFork(
    connectionId: string,
    // Linkage for a conversation opened from history: its connection resumed via
    // session_id but the row isn't bound to the connection until the first prompt
    // fires, and forking from a rendered turn needs no prompt at all. Passing
    // these lets the backend adopt the row so the fork doesn't reject as
    // unlinked. Ignored once the connection is already linked (a
    // new-conversation-then-fork). See `ConnectionManager::fork_session`.
    conversationId?: number | null,
    folderId?: number | null,
    // "Fork from here": the rendered turn to fork at. The UI always passes one;
    // omitting it forks at the tail, which the backend also falls back to for a
    // turn the agent cannot name — its call, see `resolve_fork_point`.
    forkFromTurnId?: string | null
  ): Promise<ForkResult> {
    try {
      return await transport.call("acp_fork", {
        connectionId,
        conversationId: conversationId ?? null,
        folderId: folderId ?? null,
        forkFromTurnId: forkFromTurnId ?? null,
      })
    } catch (e) {
      // A fork is serialized with prompts on the backend: it returns
      // TurnInProgress while a turn is in flight. Surface it as TurnBusyError so
      // callers can treat it as transient (re-queue) rather than a fork failure.
      if (isTurnInProgressRejection(e)) throw new TurnBusyError()
      throw e
    }
  }

  /**
   * Stop one AIR async task (`_session/async_task/stop`).
   *
   * Resolves to the adapter's own verdict, NOT "the request went through": it
   * answers `false` for a task it declines to stop (unknown, already finished, or
   * a stop already in flight). The visible result — the task's terminal state and
   * the agent's acknowledgement — arrives on the session channel either way, so
   * callers use this only to avoid claiming they stopped something they didn't.
   */
  async function acpStopAsyncTask(
    connectionId: string,
    taskId: string
  ): Promise<boolean> {
    return transport.call("acp_stop_async_task", { connectionId, taskId })
  }

  async function acpRespondPermission(
    connectionId: string,
    requestId: string,
    optionId: string
  ): Promise<void> {
    return permissionAnswerOrThrow(
      await acpRespondPermissionSettlement(connectionId, requestId, optionId)
    )
  }

  /**
   * Submit the user's answer to a blocking `ask_user_question`. Resolves the
   * parked tool call on the backend (and clears the card on every client via the
   * `question_resolved` event). Idempotent: answering an already-resolved /
   * unknown `questionId` is a no-op success.
   */
  async function acpAnswerQuestion(
    connectionId: string,
    questionId: string,
    answer: QuestionAnswer
  ): Promise<void> {
    return transport.call("acp_answer_question", {
      connectionId,
      questionId,
      answer,
    })
  }

  /**
   * Submit the user's decision on a blocking Grok `exit_plan_mode` approval
   * (approve / request-changes / abandon). Resolves the parked ext request on the
   * backend (and clears the card on every client via the `plan_approval_resolved`
   * event). Idempotent: answering an already-resolved / unknown `approvalId` is a
   * no-op success.
   */
  async function acpAnswerPlanApproval(
    connectionId: string,
    approvalId: string,
    answer: PlanApprovalAnswer
  ): Promise<void> {
    return transport.call("acp_answer_plan_approval", {
      connectionId,
      approvalId,
      answer,
    })
  }

  function acpDisconnect(connectionId: string): Promise<void>
  function acpDisconnect(
    connectionId: string,
    onlyIfIdle: true
  ): Promise<boolean>
  function acpDisconnect(
    connectionId: string,
    onlyIfIdle?: true
  ): Promise<void | boolean> {
    return transport.call(
      "acp_disconnect",
      onlyIfIdle ? { connectionId, onlyIfIdle } : { connectionId }
    )
  }

  async function acpTouchConnection(connectionId: string): Promise<boolean> {
    return transport.call("acp_touch_connection", { connectionId })
  }

  async function acpListConnections(): Promise<ConnectionInfo[]> {
    return transport.call("acp_list_connections")
  }

  async function acpGetSessionSnapshot(
    connectionId: string
  ): Promise<LiveSessionSnapshot | null> {
    return transport.call("acp_get_session_snapshot", { connectionId })
  }

  async function acpGetSessionSnapshotByConversation(
    conversationId: number
  ): Promise<LiveSessionSnapshot | null> {
    return transport.call("acp_get_session_snapshot_by_conversation", {
      conversationId,
    })
  }

  async function acpFindConnectionForConversation(
    conversationId: number,
    sessionId: string | undefined,
    agentType: AgentType
  ): Promise<ConversationConnectionInfo | null> {
    return transport.call("acp_find_connection_for_conversation", {
      conversationId,
      sessionId,
      agentType,
    })
  }

  async function acpListAgents(): Promise<AcpAgentInfo[]> {
    return transport.call("acp_list_agents")
  }

  async function acpGetAgentStatus(
    agentType: AgentType
  ): Promise<AcpAgentStatus> {
    return transport.call("acp_get_agent_status", { agentType })
  }

  // Run environment diagnostics for an agent (or a base env report when omitted).
  async function acpEnvDiagnostics(
    agentType?: AgentType
  ): Promise<AgentDiagnosticsReport> {
    return transport.call("acp_env_diagnostics", { agentType })
  }

  async function acpClearBinaryCache(agentType: AgentType): Promise<void> {
    return transport.call("acp_clear_binary_cache", { agentType })
  }

  async function acpDownloadAgentBinary(
    agentType: AgentType,
    taskId: string,
    version?: string | null
  ): Promise<void> {
    return transport.call("acp_download_agent_binary", {
      agentType,
      version: version ?? null,
      taskId,
    })
  }

  async function acpInstallUvTool(taskId: string): Promise<void> {
    // uv install downloads + extracts the toolchain from GitHub; allow well
    // beyond the default 60s web-call timeout so slow networks don't surface a
    // spurious timeout while the backend is still streaming progress.
    return transport.call(
      "acp_install_uv_tool",
      { taskId },
      { timeoutMs: 600_000 }
    )
  }

  async function acpDetectAgentLocalVersion(
    agentType: AgentType
  ): Promise<string | null> {
    return transport.call("acp_detect_agent_local_version", { agentType })
  }

  /**
   * The newest upstream release of an agent that is newer than codeg's pinned
   * version and that Custom install can fetch; `null` when there is none. Hits
   * npm or the ACP registry, so callers ask once per visit, not per render.
   */
  async function acpFetchAgentLatestRelease(
    agentType: AgentType
  ): Promise<AgentLatestRelease | null> {
    return transport.call("acp_fetch_agent_latest_release", { agentType })
  }

  async function acpPrepareNpxAgent(
    agentType: AgentType,
    registryVersion: string | null | undefined,
    taskId: string,
    cleanFirst: boolean = false,
    version?: string | null
  ): Promise<string> {
    return transport.call("acp_prepare_npx_agent", {
      agentType,
      registryVersion: registryVersion ?? null,
      version: version ?? null,
      cleanFirst,
      taskId,
    })
  }

  async function acpUninstallAgent(
    agentType: AgentType,
    taskId: string
  ): Promise<void> {
    return transport.call("acp_uninstall_agent", { agentType, taskId })
  }

  async function acpUpdateAgentPreferences(
    agentType: AgentType,
    params: {
      enabled: boolean
      env: Record<string, string>
      config_json?: string | null
      codex_auth_json?: string | null
      codex_config_toml?: string | null
    }
  ): Promise<number> {
    return transport.call("acp_update_agent_preferences", {
      agentType,
      enabled: params.enabled,
      env: params.env,
      configJson: params.config_json ?? null,
      codexAuthJson: params.codex_auth_json ?? null,
      codexConfigToml: params.codex_config_toml ?? null,
    })
  }

  /** Returns the number of running sessions left on stale config by this save
   *  (for the settings-side "N sessions need restart" toast). */
  async function acpUpdateAgentEnv(
    agentType: AgentType,
    params: {
      enabled: boolean
      env: Record<string, string>
      /** The provider to bind; absent or null unbinds. */
      binding?: ProviderBindingArgs | null
    }
  ): Promise<number> {
    return transport.call("acp_update_agent_env", {
      agentType,
      enabled: params.enabled,
      env: params.env,
      modelProviderId: params.binding?.modelProviderId ?? null,
      modelProviderProtocol: params.binding?.modelProviderProtocol ?? null,
      modelProviderModel: params.binding?.modelProviderModel ?? null,
    })
  }

  /** Returns the number of running sessions left on stale config by this save
   *  (for the settings-side "N sessions need restart" toast). */
  async function acpUpdateAgentConfig(
    agentType: AgentType,
    params: {
      config_json?: string | null
      system_instructions_content?: string | null
      /** The instructions file the editor showed: the content is written there
       *  (the agent's own file only), not to a fresh resolution. */
      system_instructions_file_path?: string | null
      codex_auth_json?: string | null
      codex_config_toml?: string | null
      /** The config.toml text the draft was loaded from: a key codeg manages
       * (`model_catalog_json`, root `model` while a catalog is published) that
       * differs from it was edited by hand, and the save is refused. */
      codex_config_toml_baseline?: string | null
      /** Compact structured codex model list. The backend publishes what it
       * makes (catalog file, `model_catalog_json`, root `model`) through one
       * commit; callers send config.toml without patching those keys. */
      codex_model_catalog?: string | null
      /** Codex sandbox / approval controls; merged onto the on-disk config.toml
       * server-side. Governs the turns codex starts itself (/goal, /review,
       * /compact) — ordinary turns carry the composer preset's policy instead. */
      codex_sandbox?: CodexSandboxStructuredConfig | null
      grok_config_toml?: string | null
      /** Grok structured controls (mode / reasoning effort); merged onto the
       * on-disk config.toml server-side. */
      grok_structured?: GrokStructuredConfig | null
      /** Raw ~/.cursor/cli-config.json text (advanced editor; whole file). */
      cursor_cli_config_json?: string | null
      /** Cursor structured controls (sandbox / permission rules); merged onto
       * the on-disk cli-config.json server-side. */
      cursor_structured?: CursorStructuredConfig | null
    }
  ): Promise<number> {
    return transport.call("acp_update_agent_config", {
      agentType,
      configJson: params.config_json ?? null,
      systemInstructionsContent: params.system_instructions_content ?? null,
      systemInstructionsFilePath: params.system_instructions_file_path ?? null,
      codexAuthJson: params.codex_auth_json ?? null,
      codexConfigToml: params.codex_config_toml ?? null,
      codexConfigTomlBaseline: params.codex_config_toml_baseline ?? null,
      codexModelCatalog: params.codex_model_catalog ?? null,
      codexSandbox: params.codex_sandbox ?? null,
      grokConfigToml: params.grok_config_toml ?? null,
      grokStructured: params.grok_structured ?? null,
      cursorCliConfigJson: params.cursor_cli_config_json ?? null,
      cursorStructured: params.cursor_structured ?? null,
    })
  }

  /**
   * Probe `qoder status -o json` for the Qoder auth card. The optional live
   * personal access token lets the probe report on the credential that is on
   * screen rather than a stale saved one.
   */
  async function acpQoderAuthStatus(
    personalAccessToken?: string
  ): Promise<QoderAuthStatus> {
    return transport.call("acp_qoder_auth_status", { personalAccessToken })
  }

  /**
   * Probe `cursor-agent status --format json` for the Cursor auth card. The
   * optional live API key lets the probe test what's on screen; subscription
   * mode passes an empty string to force (and verify) the browser-login
   * credential.
   */
  async function acpCursorAuthStatus(
    apiKey?: string
  ): Promise<CursorAuthStatus> {
    return transport.call("acp_cursor_auth_status", { apiKey })
  }

  /** List models via `cursor-agent models` for the Cursor model picker. */
  async function acpCursorListModels(
    apiKey?: string
  ): Promise<CursorModelsResult> {
    return transport.call("acp_cursor_list_models", { apiKey })
  }

  /**
   * Persist a Hermes config update. Writes the active provider's API key to
   * ~/.hermes/.env and the model/provider/base_url to ~/.hermes/config.yaml.
   * When `rawConfigYaml` is given, config.yaml is written verbatim (advanced
   * mode), bypassing the structured merge.
   */
  async function acpUpdateHermesConfig(params: {
    provider: string
    apiKey?: string | null
    model?: string | null
    baseUrl?: string | null
    rawConfigYaml?: string | null
  }): Promise<void> {
    return transport.call("acp_update_hermes_config", {
      provider: params.provider,
      apiKey: params.apiKey ?? null,
      model: params.model ?? null,
      baseUrl: params.baseUrl ?? null,
      rawConfigYaml: params.rawConfigYaml ?? null,
    })
  }

  /**
   * Persist a Kimi Code config update, keeping exactly one source authoritative.
   * `mode` "apikey" writes the codeg-managed ~/.kimi-code/config.toml provider/model
   * block AND seeds a synthetic gate token so the API key authenticates `kimi acp`
   * (its session gate only checks for a stored token); "login" clears the managed
   * block + removes our synthetic token so a real OAuth login governs; "raw" writes
   * a verbatim config.toml then seeds the gate token. Returns the number of running
   * Kimi sessions left on stale config.
   */
  async function acpUpdateKimiCodeConfig(params: {
    mode: "apikey" | "login" | "raw"
    interfaceType?: string | null
    authType?: string | null
    baseUrl?: string | null
    apiKey?: string | null
    model?: string | null
    maxContextSize?: number | null
    vertexProject?: string | null
    vertexLocation?: string | null
    rawConfigToml?: string | null
    /** Declares a thinking capability on the managed model, which is what makes
     * `kimi acp` advertise its Thinking picker in the composer at all. */
    reasoningEnabled?: boolean | null
    /** Declares `always_thinking` instead of `thinking` — no "Off" row. */
    alwaysThinking?: boolean | null
    /** The reasoning levels the composer offers; passed to the provider verbatim. */
    supportEfforts?: string[] | null
    defaultEffort?: string | null
  }): Promise<number> {
    return transport.call("acp_update_kimi_code_config", {
      mode: params.mode,
      interfaceType: params.interfaceType ?? null,
      authType: params.authType ?? null,
      baseUrl: params.baseUrl ?? null,
      apiKey: params.apiKey ?? null,
      model: params.model ?? null,
      maxContextSize: params.maxContextSize ?? null,
      vertexProject: params.vertexProject ?? null,
      vertexLocation: params.vertexLocation ?? null,
      rawConfigToml: params.rawConfigToml ?? null,
      reasoningEnabled: params.reasoningEnabled ?? null,
      alwaysThinking: params.alwaysThinking ?? null,
      supportEfforts: params.supportEfforts ?? null,
      defaultEffort: params.defaultEffort ?? null,
    })
  }

  /**
   * Apply a structured Pi config update. Merge-writes pi's native
   * `~/.pi/agent/settings.json` (`defaultProvider` / `defaultModel` /
   * `defaultThinkingLevel`) and, when an API key is supplied,
   * `~/.pi/agent/auth.json` (`{ "<provider>": { "type": "api_key", "key": ... } }`),
   * preserving every other key in both files.
   */
  async function acpUpdatePiConfig(params: {
    provider: string
    model: string
    thinkingLevel?: string
    apiKey?: string
    /** Custom/self-hosted provider endpoint. When set, `provider` is written to
     * `models.json` (with `customApi` as the wire protocol). Omit for built-ins. */
    customBaseUrl?: string
    customApi?: string
    /** Reasoning declaration for `model` inside the custom provider — pi refuses every
     * thinking level for a model that doesn't declare one. Omit to leave whatever the
     * entry already says untouched (built-in providers carry pi's own declaration). */
    modelReasoning?: {
      reasoning: boolean
      thinkingLevelMap: Record<string, string | null>
    }
    /** The custom provider's whole model list (the chosen model always kept);
     * omit to add the model to whatever the list holds. */
    customModels?: string[]
  }): Promise<void> {
    return transport.call("acp_update_pi_config", {
      provider: params.provider,
      model: params.model,
      thinkingLevel: params.thinkingLevel ?? null,
      apiKey: params.apiKey ?? null,
      customBaseUrl: params.customBaseUrl ?? null,
      customApi: params.customApi ?? null,
      modelReasoning: params.modelReasoning ?? null,
      customModels: params.customModels ?? null,
    })
  }

  /**
   * Read pi's current native config for the settings panel: the three
   * `settings.json` model keys plus the provider names present in `auth.json`
   * (sorted). Missing files surface as `null` / an empty list.
   */
  async function loadPiConfig(): Promise<{
    defaultProvider: string | null
    defaultModel: string | null
    defaultThinkingLevel: string | null
    authProviders: string[]
    /** Custom/self-hosted providers defined in `models.json`, sorted by id. Used
     * to rehydrate the custom-provider form and detect a custom `defaultProvider`. */
    customProviders: {
      id: string
      baseUrl: string
      api: string
      /** Models the provider defines, sorted by id. `reasoning: null` means the
       * entry never declared one — distinct from an explicit `false`. */
      models: {
        id: string
        reasoning: boolean | null
        thinkingLevelMap: Record<string, string | null>
      }[]
    }[]
  }> {
    return transport.call("acp_load_pi_config", {})
  }

  /**
   * pi's built-in model catalog, asked of the configured pi runtime (offline — no
   * session, no prompt, no network).
   */
  async function listPiModelCapabilities(): Promise<PiModelCatalog> {
    return transport.call("acp_list_pi_model_capabilities", {})
  }

  /**
   * Read the DeepSeek Harness model catalog — `llm-deepseek.models` in
   * `$DSH_HOME/settings.yaml` — for the settings panel. A missing document is
   * "inheriting the agent's built-in list", not an error; an unreadable one
   * arrives as `error` so the panel can refuse to edit it.
   */
  async function loadDeepSeekModelCatalog(
    version?: string | null
  ): Promise<DeepSeekModelCatalog> {
    return transport.call("acp_load_deepseek_model_catalog", {
      version: version ?? null,
    })
  }

  /**
   * Store the DeepSeek Harness model catalog, replacing `llm-deepseek.models`
   * and leaving every other key (and every comment) in the document alone.
   *
   * `null` — and an empty list — REMOVE the key, so the agent's built-in catalog
   * is inherited again. Invalid entries are rejected before anything is written.
   * The agent reads the document at launch, so a save reaches sessions started
   * after it, not the ones already running.
   */
  async function updateDeepSeekModelCatalog(
    models: DeepSeekCatalogModel[] | null,
    version?: string | null
  ): Promise<void> {
    return transport.call("acp_update_deepseek_model_catalog", {
      models,
      version: version ?? null,
    })
  }

  /**
   * Validate a user-supplied custom pi binary (BYO-pi): resolve it (path or
   * `PATH`) and best-effort read its `--version`. A not-found binary returns
   * `{ found: false, resolvedPath: null, version: null }` (not an error).
   */
  async function acpValidatePiCommand(command: string): Promise<{
    found: boolean
    resolvedPath: string | null
    version: string | null
  }> {
    return transport.call("acp_validate_pi_command", { command })
  }

  /**
   * Begin signing in to Antigravity on a machine with no browser.
   *
   * `agy acp --login` prints a Google consent URL and waits on stdin for the
   * authorization code. The backend spawns that child, scrapes the link, and
   * hands it back so the consent can happen in whatever browser the user has.
   */
  async function acpAntigravityLoginStart(
    methodId: string
  ): Promise<AntigravityLoginStart> {
    // The backend spawns `agy acp --login` and waits up to 20s for the printed
    // link. The remote-desktop proxy's 30s default leaves little margin on a
    // loaded machine, so the ceiling clears the backend's own generously.
    return transport.call(
      "acp_antigravity_login_start",
      { methodId },
      { timeoutMs: 180_000 }
    )
  }

  /**
   * Finish that sign-in with the authorization code (or the full address the
   * browser landed on). The backend writes it to the `agy acp --login` child's
   * stdin and waits for the CLI to exchange it and store the credential.
   */
  async function acpAntigravityLoginFinish(
    handle: string,
    redirect: string
  ): Promise<AntigravityLoginOutcome> {
    // Up to 180s for the CLI's token exchange. Timing out under that would be the
    // worst case available: the attempt is already spent, so the sign-in cannot
    // be retried, and its result would be lost with it.
    return transport.call(
      "acp_antigravity_login_finish",
      { handle, redirect },
      { timeoutMs: 240_000 }
    )
  }

  /** Abandon a pending browser-free sign-in and stop its agent process. */
  async function acpAntigravityLoginCancel(handle: string): Promise<void> {
    return transport.call("acp_antigravity_login_cancel", { handle })
  }

  /**
   * Clear the credential Antigravity is holding (through the CLI's ACP
   * `logout`), so the next sign-in can reach a different Google account.
   * Running Antigravity sessions end first, since they would write it back.
   */
  async function acpAntigravitySignOut(): Promise<void> {
    // The backend spawns `agy acp` and puts two requests to it, 30s each, after
    // ending any sign-in still exchanging a code. The transport defaults — 60s
    // on web, 30s through the remote-desktop proxy — could abort mid-way.
    return transport.call(
      "acp_antigravity_sign_out",
      {},
      { timeoutMs: 180_000 }
    )
  }

  /**
   * Which repo-shipped pi resources a workspace ships, and whether any trust
   * decision already covers it. Read-only.
   */
  async function acpPiProjectTrustState(
    workspace: string
  ): Promise<PiProjectTrustState> {
    return transport.call("acp_pi_project_trust_state", { workspace })
  }

  /**
   * Record (`true`/`false`) or clear (`null`) a project-trust decision in pi's
   * `trust.json`. The only path that writes trust — call it from an explicit user
   * action, never automatically: a `true` here lets the repo's `.pi/extensions`
   * execute at pi startup, is inherited by every subdirectory, and also applies to
   * the user's standalone `pi` CLI.
   */
  async function acpPiSetProjectTrust(
    workspace: string,
    trusted: boolean | null
  ): Promise<void> {
    return transport.call("acp_pi_set_project_trust", { workspace, trusted })
  }

  /**
   * Record that the user reviewed an existing grant and chose to keep it, which
   * clears the launch gate for that folder. Leaves pi's `trust.json` alone — the
   * grant itself isn't changing, only codeg's record that it was confirmed.
   */
  async function acpPiAcknowledgeProjectTrust(
    workspace: string
  ): Promise<void> {
    return transport.call("acp_pi_acknowledge_project_trust", { workspace })
  }

  /** Every decision in pi's `trust.json`, for review and revocation. */
  async function acpPiListTrustEntries(): Promise<PiTrustEntry[]> {
    return transport.call("acp_pi_list_trust_entries", {})
  }

  /**
   * Install the `pi` binary (`@earendil-works/pi-coding-agent`) globally via npm.
   * This is the prerequisite pi-acp spawns as `pi --mode rpc` — distinct from the
   * `pi-acp` adapter that `acpPrepareNpxAgent` installs. Progress streams on the
   * shared `app://agent-install` topic; pass `taskId` to `useAgentInstallStream`
   * (or `acpInstallStream`) to receive the log lines.
   */
  async function acpInstallPiBinary(taskId: string): Promise<void> {
    return transport.call(
      "acp_install_pi_binary",
      { taskId },
      { timeoutMs: 600_000 }
    )
  }

  /** Uninstall the global `pi` binary. Streams on `app://agent-install` too. */
  async function acpUninstallPiBinary(taskId: string): Promise<void> {
    return transport.call("acp_uninstall_pi_binary", { taskId })
  }

  /**
   * Launch Hermes's interactive setup in the OS terminal (desktop only). `kind`
   * picks the flow; the backend constructs the exact command from the registry
   * recipe (no arbitrary shell text crosses the boundary).
   */
  async function acpOpenHermesSetupTerminal(
    kind: "setup" | "model"
  ): Promise<void> {
    return transport.call("acp_open_hermes_setup_terminal", { kind })
  }

  /** Ensure ~/.hermes exists and reveal it in the system file manager (desktop). */
  async function acpRevealHermesHome(): Promise<void> {
    return transport.call("acp_reveal_hermes_home", {})
  }

  async function acpReorderAgents(agentTypes: AgentType[]): Promise<void> {
    return transport.call("acp_reorder_agents", { agentTypes })
  }

  async function acpListCustomAgents(): Promise<CustomAgentInfo[]> {
    return transport.call("acp_list_custom_agents", {})
  }

  async function acpSaveCustomAgent(params: {
    registryId: string
    name: string
    description?: string
    version?: string
    distributionKind: CustomDistributionKind
    spec: CustomAgentSpec
    iconUrl?: string | null
    skillsSharedStore?: boolean
    skillsDir?: string | null
    /**
     * "registry" | "manual". Omitted = the backend keeps the stored row's
     * provenance (or "manual" for a new row).
     */
    source?: string
    /** Optional version-probe command; full-replace like the skills fields. */
    versionProbe?: string | null
    /**
     * MCP declaration. Omitted = the backend keeps the stored row's value (or
     * on, for a new row) — the safe default here is what is already stored.
     */
    supportsMcp?: boolean
  }): Promise<void> {
    return transport.call("acp_save_custom_agent", { params })
  }

  /**
   * Change ONE declaration on a stored custom-agent definition.
   *
   * `acp_save_custom_agent` is a full replace: a declaration the payload leaves
   * out is cleared, not kept — so a caller that edits one field has to send every
   * other field back. That makes the payload only as fresh as whatever the caller
   * is holding, and the settings page renders several independent cards over the
   * SAME definition, each loaded once on mount. Sending a card's own snapshot
   * therefore lets it revert a save another card made after it mounted (turn MCP
   * off in one card, flip a skills switch in the other, and MCP comes back on).
   *
   * So the definition is re-read here, immediately before the write, and the
   * patch is applied to THAT. Callers pass only what they are actually changing,
   * and a stale card cannot resurrect a value it never showed. The remaining
   * window is read-to-write, which is as narrow as this gets without a
   * compare-and-swap on the backend.
   */
  async function acpPatchCustomAgent(
    registryId: string,
    patch: Partial<
      Pick<
        CustomAgentInfo,
        "skillsSharedStore" | "skillsDir" | "supportsMcp" | "versionProbe"
      >
    >
  ): Promise<void> {
    const current = (await acpListCustomAgents()).find(
      (a) => a.registryId === registryId
    )
    if (!current) {
      // Deleted from another window while this card was open. Failing is right:
      // saving would re-create the definition the user just removed.
      throw new Error(`Custom agent ${registryId} no longer exists`)
    }
    return acpSaveCustomAgent({
      registryId: current.registryId,
      name: current.name,
      description: current.description,
      version: current.version,
      distributionKind: current.distributionKind as CustomDistributionKind,
      spec: current.spec,
      iconUrl: current.iconUrl,
      source: current.source,
      skillsSharedStore: current.skillsSharedStore,
      skillsDir: current.skillsDir,
      supportsMcp: current.supportsMcp,
      versionProbe: current.versionProbe,
      ...patch,
    })
  }

  async function acpDeleteCustomAgent(
    registryId: string,
    deleteTranscripts: boolean
  ): Promise<void> {
    return transport.call("acp_delete_custom_agent", {
      registryId,
      deleteTranscripts,
    })
  }

  /** Fetch the public ACP registry (network). */
  async function acpFetchRegistryCatalog(): Promise<RegistryCatalogAgent[]> {
    return transport.call("acp_fetch_registry_catalog", {})
  }

  async function acpAddRegistryAgent(
    registryId: string,
    distributionKind?: CustomDistributionKind
  ): Promise<void> {
    return transport.call("acp_add_registry_agent", {
      registryId,
      distributionKind,
    })
  }

  /**
   * The platform key (`darwin-aarch64`, …) binary distributions are keyed by on
   * the machine that runs installs — the server in server mode, hence a backend
   * question rather than a userAgent sniff.
   */
  async function acpCurrentPlatform(): Promise<string> {
    return transport.call("acp_current_platform", {})
  }

  async function codexRequestDeviceCode(): Promise<{
    userCode: string
    verificationUrl: string
    deviceAuthId: string
    interval: number
  }> {
    return transport.call("codex_request_device_code", {})
  }

  async function codexPollDeviceCode(params: {
    deviceAuthId: string
    userCode: string
  }): Promise<{
    status: "pending" | "success" | "error"
    message?: string
    idToken?: string
    accessToken?: string
    refreshToken?: string
    accountId?: string
  }> {
    return transport.call("codex_poll_device_code", {
      deviceAuthId: params.deviceAuthId,
      userCode: params.userCode,
    })
  }

  async function acpPreflight(
    agentType: AgentType,
    forceRefresh?: boolean
  ): Promise<PreflightResult> {
    return transport.call("acp_preflight", {
      agentType,
      forceRefresh: forceRefresh ?? null,
    })
  }

  async function opencodeListPlugins(): Promise<OpencodePluginList> {
    return transport.call("opencode_list_plugins", {})
  }

  async function opencodeProviderCatalog(
    forceRefresh?: boolean
  ): Promise<OpenCodeCatalogProvider[]> {
    return transport.call("opencode_provider_catalog", {
      forceRefresh: forceRefresh ?? null,
    })
  }

  /** The official codex model catalog (full ModelInfo entries), sourced at runtime
   *  from the codex codeg actually launches (cache + bundled fallback). Used for
   *  the official list, "quick-add official", and as the clone template for custom
   *  entries. Pass `forceRefresh` to bypass the cache and re-run codex. */
  async function codexBundledCatalog(
    forceRefresh?: boolean
  ): Promise<CodexModelInfo[]> {
    return transport.call("codex_bundled_catalog", {
      forceRefresh: forceRefresh ?? null,
    })
  }

  /** Every integration OpenCode 2 knows (providers, mostly), with how each is
   *  connected. Asked of OpenCode itself, with the environment a session would
   *  launch it with; never carries a secret. Needs OpenCode 2 installed. */
  async function opencodeListIntegrations(): Promise<OpenCodeIntegration[]> {
    return transport.call("opencode_list_integrations", {})
  }

  /** Store an API key for an OpenCode integration in OpenCode's own credential
   *  store. Returns the integrations as that leaves them, and how many running
   *  OpenCode sessions need a restart to use it. */
  async function opencodeConnectKey(
    request: OpenCodeConnectKeyRequest
  ): Promise<OpenCodeCredentialChange> {
    return transport.call("opencode_connect_key", { request })
  }

  /** Remove every credential OpenCode stores for an integration. */
  async function opencodeDisconnectProvider(
    integrationId: string
  ): Promise<OpenCodeCredentialChange> {
    return transport.call("opencode_disconnect_provider", {
      integrationId,
    })
  }

  /** Fetch a provider's model list for the settings page, without publishing
   *  it (the next save does). A native catalog is checked by the codex that
   *  would run; the answer is cached for that save. */
  async function codexFetchEndpointCatalog(
    params: CodexCatalogRequest
  ): Promise<CodexEndpointCatalogView> {
    return transport.call("codex_fetch_endpoint_catalog", { params })
  }

  /** What saving this Codex draft would make of the keys codeg manages. Never
   *  fetches, checks or writes. */
  async function codexCatalogPlanPreview(params: {
    configToml: string
    authJson?: string | null
    modelList?: string | null
  }): Promise<CodexPlanPreview> {
    return transport.call("codex_catalog_plan_preview", { params })
  }

  /** The published provider list, when it answers this request. */
  async function codexEndpointCatalogPublished(
    params: CodexCatalogRequest
  ): Promise<CodexCatalogLookup> {
    return transport.call("codex_endpoint_catalog_published", { params })
  }

  /** The cached answer to exactly this request. Never fetches. */
  async function codexEndpointCatalogCached(
    params: CodexCatalogRequest
  ): Promise<CodexCatalogLookup> {
    return transport.call("codex_endpoint_catalog_cached", { params })
  }

  /** What is published under codeg's CODEX_HOME, and how refreshing it goes. */
  async function codexEndpointCatalogStatus(): Promise<CodexCatalogStatus> {
    return transport.call("codex_endpoint_catalog_status", {})
  }

  /** "Refresh now": fetch the provider list whatever its age and publish what
   *  the current settings make of it. */
  async function codexRefreshEndpointCatalog(): Promise<CodexCatalogStatus> {
    return transport.call("codex_refresh_endpoint_catalog", {})
  }

  /** Declare `spec` in OpenCode's `plugins`; OpenCode installs a package plugin
   *  itself the next time a session starts. */
  async function opencodeAddPlugin(spec: string): Promise<OpencodePluginList> {
    return transport.call("opencode_add_plugin", { spec })
  }

  /** Remove every declaration of `spec` from OpenCode's plugin lists. */
  async function opencodeRemovePlugin(
    spec: string
  ): Promise<OpencodePluginList> {
    return transport.call("opencode_remove_plugin", { spec })
  }

  async function acpListAgentSkills(params: {
    agentType: AgentType
    workspacePath?: string | null
    /** Also list the dangling links under a skill's name (owner `broken`), so
     *  they can be repaired or removed. Only the Harness page asks: an older
     *  backend ignores it. */
    includeBroken?: boolean
  }): Promise<AgentSkillsListResult> {
    return transport.call("acp_list_agent_skills", {
      agentType: params.agentType,
      workspacePath: params.workspacePath ?? null,
      ...(params.includeBroken ? { includeBroken: true } : {}),
    })
  }

  /**
   * The skills an agent's sessions can load, for the composer menus. For
   * OpenCode that is every skill it reads (`.claude` folders and the folders
   * above the workspace included), more than the Skills settings page manages
   * through {@link acpListAgentSkills}; for every other agent the two agree.
   */
  async function acpListAgentRuntimeSkills(params: {
    agentType: AgentType
    workspacePath?: string | null
  }): Promise<AgentSkillsListResult> {
    return transport.call("acp_list_agent_runtime_skills", {
      agentType: params.agentType,
      workspacePath: params.workspacePath ?? null,
    })
  }

  async function acpReadAgentSkill(params: {
    agentType: AgentType
    scope: AgentSkillScope
    skillId: string
    workspacePath?: string | null
  }): Promise<AgentSkillContent> {
    return transport.call("acp_read_agent_skill", {
      agentType: params.agentType,
      scope: params.scope,
      skillId: params.skillId,
      workspacePath: params.workspacePath ?? null,
    })
  }

  async function acpSaveAgentSkill(params: {
    agentType: AgentType
    scope: AgentSkillScope
    skillId: string
    content: string
    workspacePath?: string | null
    layout?: AgentSkillLayout | null
    /**
     * A new skill: refused (`id_taken`) when the id is already used in any
     * directory of the scope or in Codeg's store. Without it an existing skill
     * of that id is updated.
     */
    create?: boolean
  }): Promise<AgentSkillItem> {
    return transport.call("acp_save_agent_skill", {
      agentType: params.agentType,
      scope: params.scope,
      skillId: params.skillId,
      content: params.content,
      workspacePath: params.workspacePath ?? null,
      layout: params.layout ?? null,
      ...(params.create ? { create: true } : {}),
    })
  }

  async function acpDeleteAgentSkill(params: {
    agentType: AgentType
    scope: AgentSkillScope
    skillId: string
    workspacePath?: string | null
  }): Promise<void> {
    return transport.call("acp_delete_agent_skill", {
      agentType: params.agentType,
      scope: params.scope,
      skillId: params.skillId,
      workspacePath: params.workspacePath ?? null,
    })
  }

  // ─── Experts (built-in expert skills) ───────────────────────────────────

  async function expertsList(): Promise<ExpertListItem[]> {
    return transport.call("experts_list")
  }

  /** One round-trip snapshot of every (expert, agent) link state for the matrix. */
  async function expertsListAllInstallStatuses(): Promise<
    ExpertInstallStatus[]
  > {
    return transport.call("experts_list_all_install_statuses")
  }

  /** Apply a batch of enable/disable ops; returns one result per op. */
  async function expertsApplyLinks(ops: LinkOp[]): Promise<LinkOpResult[]> {
    return transport.call("experts_apply_links", { ops })
  }

  async function expertsReadContent(expertId: string): Promise<string> {
    return transport.call("experts_read_content", { expertId })
  }

  async function expertsOpenCentralDir(): Promise<string> {
    return transport.call("experts_open_central_dir")
  }

  // ─── Science (built-in scientific-research skills) ──────────────────────
  // Link statuses reuse the Expert* DTOs (like office tools do): the
  // `expertId` field carries the science skill id.

  async function scienceList(): Promise<ScienceListItem[]> {
    return transport.call("science_list")
  }

  /** One round-trip snapshot of every (science skill, agent) link state. */
  async function scienceListAllInstallStatuses(): Promise<
    ExpertInstallStatus[]
  > {
    return transport.call("science_list_all_install_statuses")
  }

  /** Apply a batch of enable/disable ops; returns one result per op. */
  async function scienceApplyLinks(ops: LinkOp[]): Promise<LinkOpResult[]> {
    return transport.call("science_apply_links", { ops })
  }

  async function scienceReadContent(skillId: string): Promise<string> {
    return transport.call("science_read_content", { skillId })
  }

  // ─── Custom (user-authored) skills ──────────────────────────────────────
  // The fourth skill pack: user-created skills in the same central store, told
  // apart from the built-in packs by exclusion. Link statuses reuse the Expert*
  // DTOs (`expertId` carries the custom skill id).

  async function customList(): Promise<CustomSkillItem[]> {
    return transport.call("custom_list")
  }

  /** One round-trip snapshot of every (custom skill, agent) link state. */
  async function customListAllInstallStatuses(): Promise<
    ExpertInstallStatus[]
  > {
    return transport.call("custom_list_all_install_statuses")
  }

  /** Apply a batch of enable/disable ops; returns one result per op. */
  async function customApplyLinks(ops: LinkOp[]): Promise<LinkOpResult[]> {
    return transport.call("custom_apply_links", { ops })
  }

  async function customReadSkill(id: string): Promise<string> {
    return transport.call("custom_read_skill", { id })
  }

  async function customCreateSkill(params: {
    id: string
    content: string
  }): Promise<CustomSkillItem> {
    return transport.call("custom_create_skill", {
      id: params.id,
      content: params.content,
    })
  }

  async function customSaveSkill(params: {
    id: string
    content: string
  }): Promise<CustomSkillItem> {
    return transport.call("custom_save_skill", {
      id: params.id,
      content: params.content,
    })
  }

  async function customDuplicateSkill(params: {
    sourceId: string
    newId: string
  }): Promise<CustomSkillItem> {
    return transport.call("custom_duplicate_skill", {
      sourceId: params.sourceId,
      newId: params.newId,
    })
  }

  async function customImportSkill(params: {
    sourcePath: string
    id?: string | null
  }): Promise<CustomSkillItem> {
    return transport.call("custom_import_skill", {
      sourcePath: params.sourcePath,
      id: params.id ?? null,
    })
  }

  /**
   * Import an agent's own (global-scope) skills into the shared central store so
   * they can be re-enabled for any agent. Returns one result per id; skills
   * already in the store are reported as `skipped`, not errors.
   */
  async function customImportFromAgent(params: {
    agentType: AgentType
    ids: string[]
  }): Promise<CustomImportResult[]> {
    return transport.call("custom_import_from_agent", {
      agentType: params.agentType,
      ids: params.ids,
    })
  }

  /** Batch-delete custom skills (cleans up their agent links first). */
  async function customDeleteSkills(
    ids: string[]
  ): Promise<CustomDeleteResult[]> {
    return transport.call("custom_delete_skills", { ids })
  }

  // ─── Office tools ───

  async function officecliDetect(): Promise<OfficecliInfo> {
    return transport.call("officecli_detect")
  }

  async function officecliInstall(taskId: string): Promise<OfficecliInfo> {
    // The vendor installer downloads + extracts a multi-MB binary; allow well
    // beyond the default 60s web-call timeout so slow networks don't surface a
    // spurious timeout while progress is still streaming. Sits 30s ABOVE the
    // backend's own 600s deadline so the backend's structured timeout error wins
    // the race instead of a generic transport abort. `taskId` correlates the
    // `app://officecli-install` stream the settings page subscribes to.
    return transport.call(
      "officecli_install",
      { taskId },
      { timeoutMs: 630_000 }
    )
  }

  async function officecliUninstall(): Promise<OfficecliInfo> {
    return transport.call("officecli_uninstall")
  }

  async function officecliListSkills(): Promise<OfficecliSkill[]> {
    return transport.call("officecli_list_skills")
  }

  async function officecliSyncSkills(): Promise<SkillSyncReport> {
    return transport.call("officecli_sync_skills")
  }

  /** One round-trip snapshot of every (skill, agent) link state for the matrix. */
  async function officecliSkillListAllInstallStatuses(): Promise<
    ExpertInstallStatus[]
  > {
    return transport.call("officecli_skill_list_all_install_statuses")
  }

  /** Apply a batch of enable/disable ops; returns one result per op. */
  async function officecliSkillApplyLinks(
    ops: LinkOp[]
  ): Promise<LinkOpResult[]> {
    return transport.call("officecli_skill_apply_links", { ops })
  }

  async function officecliSkillReadContent(skillId: string): Promise<string> {
    return transport.call("officecli_skill_read_content", { skillId })
  }

  /**
   * Render an office file (.docx/.xlsx/.pptx) to self-contained HTML via the
   * OfficeCLI backend, for the in-app preview. `path` is relative to `rootPath`.
   */
  async function officecliRenderHtml(
    rootPath: string,
    path: string
  ): Promise<string> {
    return transport.call("officecli_render_html", { rootPath, path })
  }

  /**
   * Start (or share, by ref-count) a long-lived `officecli watch` preview server
   * for an office file and return its loopback `port` plus a per-watch `cap`
   * capability. `path` is relative to `rootPath`. Live refresh is driven by
   * officecli's own SSE channel, so the preview no longer re-reads (and locks)
   * the file the way the one-shot {@link officecliRenderHtml} did.
   *
   * `cap` is only used by web/server mode, where the iframe loads the preview
   * through the `/api/office-watch-proxy/{port}` reverse proxy and authenticates
   * with `?cap=` (the master token never enters the iframe). Desktop ignores it.
   */
  async function startOfficeWatch(
    rootPath: string,
    path: string
  ): Promise<{ port: number; cap: string; hold?: string }> {
    // Allow the backend's 120s cold-start budget plus cleanup/response overhead.
    return transport.call(
      "start_office_watch",
      { rootPath, path },
      { timeoutMs: 150_000 }
    )
  }

  /** Release one reference to an office file's watch preview server. */
  async function stopOfficeWatch(
    rootPath: string,
    path: string,
    cap?: string,
    hold?: string
  ): Promise<void> {
    return transport.call("stop_office_watch", {
      rootPath,
      path,
      cap,
      hold,
    })
  }

  /**
   * Renew this window's hold on the watch named by `cap`, and say whether it is
   * still the live one serving the file — false once it was stopped, crashed,
   * or replaced by a new one. A web page's hold lapses when the page goes quiet
   * (the server can't tell a closed browser from one that just isn't talking),
   * so a preview renews on a timer, naming its `hold`; one that lapsed meanwhile
   * comes back. A desktop window's never lapses, and for it this only asks.
   */
  async function renewOfficeWatch(
    rootPath: string,
    path: string,
    cap: string,
    hold?: string
  ): Promise<boolean> {
    return transport.call("renew_office_watch", {
      rootPath,
      path,
      cap,
      hold,
    })
  }

  async function getSystemProxySettings(): Promise<SystemProxySettings> {
    return transport.call("get_system_proxy_settings")
  }

  async function updateSystemProxySettings(
    settings: SystemProxySettings
  ): Promise<SystemProxySettings> {
    return transport.call("update_system_proxy_settings", { settings })
  }

  async function getSystemLanguageSettings(): Promise<SystemLanguageSettings> {
    return transport.call("get_system_language_settings")
  }

  async function updateSystemLanguageSettings(
    settings: SystemLanguageSettings
  ): Promise<SystemLanguageSettings> {
    return transport.call("update_system_language_settings", { settings })
  }

  async function getSystemTerminalSettings(): Promise<SystemTerminalSettings> {
    return transport.call("get_system_terminal_settings")
  }

  async function updateSystemTerminalSettings(
    settings: SystemTerminalSettings
  ): Promise<SystemTerminalSettings> {
    return transport.call("update_system_terminal_settings", { settings })
  }

  async function getAvailableTerminalShells(): Promise<AvailableTerminalShells> {
    return transport.call("get_available_terminal_shells")
  }

  async function probeTerminalShellPath(path: string): Promise<boolean> {
    return transport.call("probe_terminal_shell_path", { path })
  }

  async function getSystemRenderingSettings(): Promise<SystemRenderingSettings> {
    return (isDesktop() ? shellTransport() : transport).call(
      "get_system_rendering_settings"
    )
  }

  async function updateSystemRenderingSettings(
    settings: SystemRenderingSettings
  ): Promise<SystemRenderingSettings> {
    return (isDesktop() ? shellTransport() : transport).call(
      "update_system_rendering_settings",
      { settings }
    )
  }

  async function getSystemAutostartSettings(): Promise<SystemAutostartSettings> {
    return (isDesktop() ? shellTransport() : transport).call(
      "get_system_autostart_settings"
    )
  }

  async function updateSystemAutostartSettings(
    settings: SystemAutostartSettings
  ): Promise<SystemAutostartSettings> {
    return (isDesktop() ? shellTransport() : transport).call(
      "update_system_autostart_settings",
      { settings }
    )
  }

  async function getSystemCloseBehaviorSettings(): Promise<SystemCloseBehaviorSettingsView> {
    return (isDesktop() ? shellTransport() : transport).call(
      "get_system_close_behavior_settings"
    )
  }

  async function updateSystemCloseBehaviorSettings(
    behavior: CloseWindowBehavior
  ): Promise<SystemCloseBehaviorSettingsView> {
    return (isDesktop() ? shellTransport() : transport).call(
      "update_system_close_behavior_settings",
      {
        behavior,
      }
    )
  }

  /**
   * Answer an open close prompt. The backend holds a "a prompt is up" flag that
   * only this call clears, so every dismissal path — including Cancel and the
   * Esc key — has to reach it or the close button goes dead for the session.
   */
  async function resolveCloseRequest(
    action: "minimize" | "exit" | "cancel",
    remember: boolean
  ): Promise<void> {
    return (isDesktop() ? shellTransport() : transport).call(
      "resolve_close_request",
      { action, remember }
    )
  }

  async function listenCloseRequest(
    handler: (payload: CloseRequestPayload) => void
  ): Promise<() => void> {
    return (
      isDesktop() ? shellTransport() : transport
    ).subscribe<CloseRequestPayload>(CLOSE_REQUEST_EVENT, handler)
  }

  async function getLogSettings(): Promise<LogSettingsView> {
    return transport.call("get_log_settings")
  }

  async function setLogSettings(settings: LogSettings): Promise<LogSettings> {
    return transport.call("set_log_settings", { settings })
  }

  async function getRecentLogs(params: {
    limit: number
    minLevel?: string
    search?: string
  }): Promise<LogRecord[]> {
    return transport.call("get_recent_logs", {
      limit: params.limit,
      minLevel: params.minLevel,
      search: params.search,
    })
  }

  async function listLogFiles(): Promise<LogFileInfo[]> {
    return transport.call("list_log_files")
  }

  /** Ensure the logs dir exists and return its absolute path (desktop only). */
  async function openLogsDir(): Promise<string> {
    return transport.call("open_logs_dir")
  }

  /** Read a single on-disk log file (web download / paginate). Returns the
   * newest `maxBytes` when capped. */
  async function readLogFile(name: string, maxBytes?: number): Promise<string> {
    return transport.call("read_log_file", { name, maxBytes })
  }

  async function subscribeLogAppended(
    handler: (record: LogRecord) => void
  ): Promise<() => void> {
    return transport.subscribe<LogRecord>(LOG_APPENDED_EVENT, handler)
  }

  async function subscribeLogSettingsChanged(
    handler: (settings: LogSettings) => void
  ): Promise<() => void> {
    return transport.subscribe<LogSettings>(LOG_SETTINGS_CHANGED_EVENT, handler)
  }

  // --- Version Control ---

  async function detectGit(): Promise<GitDetectResult> {
    return transport.call("detect_git")
  }

  async function testGitPath(path: string): Promise<GitDetectResult> {
    return transport.call("test_git_path", { path })
  }

  async function getGitSettings(): Promise<GitSettings> {
    return transport.call("get_git_settings")
  }

  async function updateGitSettings(
    settings: GitSettings
  ): Promise<GitSettings> {
    return transport.call("update_git_settings", { settings })
  }

  async function getGitHubAccounts(): Promise<GitHubAccountsSettings> {
    return transport.call("get_github_accounts")
  }

  async function validateGitHubToken(
    serverUrl: string,
    token: string
  ): Promise<GitHubTokenValidation> {
    return transport.call("validate_github_token", { serverUrl, token })
  }

  /** Same answer shape as GitHub's, from `GET /api/v4/user` (+ the token's own
   *  scopes, which GitLab reports on a separate endpoint). */
  async function validateGitLabToken(
    serverUrl: string,
    token: string
  ): Promise<GitHubTokenValidation> {
    return transport.call("validate_gitlab_token", { serverUrl, token })
  }

  /** Same answer shape again, from Gitea's `GET /api/v1/user`. `scopes` always
   *  comes back empty: Gitea reports a token's scopes only on an endpoint that
   *  wants the account password and refuses the token being checked. */
  async function validateGiteaToken(
    serverUrl: string,
    token: string
  ): Promise<GitHubTokenValidation> {
    return transport.call("validate_gitea_token", { serverUrl, token })
  }

  /** CNB is its own API dialect: `https://api.cnb.cool` with a `Bearer` token. */
  async function validateCnbToken(
    serverUrl: string,
    token: string
  ): Promise<GitHubTokenValidation> {
    return transport.call("validate_cnb_token", { serverUrl, token })
  }

  async function updateGitHubAccounts(
    settings: GitHubAccountsSettings
  ): Promise<GitHubAccountsSettings> {
    return transport.call("update_github_accounts", { settings })
  }

  async function saveAccountToken(
    accountId: string,
    token: string
  ): Promise<void> {
    return transport.call("save_account_token", { accountId, token })
  }

  async function getAccountToken(accountId: string): Promise<string | null> {
    return transport.call("get_account_token", { accountId })
  }

  async function deleteAccountToken(accountId: string): Promise<void> {
    return transport.call("delete_account_token", { accountId })
  }

  async function mcpScanLocal(): Promise<LocalMcpScan> {
    return transport.call("mcp_scan_local")
  }

  async function mcpListMarketplaces(): Promise<McpMarketplaceProvider[]> {
    return transport.call("mcp_list_marketplaces")
  }

  async function mcpSearchMarketplace(params: {
    providerId: string
    query?: string | null
    limit?: number | null
  }): Promise<McpMarketplaceItem[]> {
    return transport.call("mcp_search_marketplace", {
      providerId: params.providerId,
      query: params.query ?? null,
      limit: params.limit ?? null,
    })
  }

  async function mcpGetMarketplaceServerDetail(params: {
    providerId: string
    serverId: string
  }): Promise<McpMarketplaceServerDetail> {
    return transport.call("mcp_get_marketplace_server_detail", {
      providerId: params.providerId,
      serverId: params.serverId,
    })
  }

  async function mcpInstallFromMarketplace(params: {
    providerId: string
    serverId: string
    apps: McpAppType[]
    specOverride?: Record<string, unknown> | null
    optionId?: string | null
    protocol?: string | null
    parameterValues?: Record<string, unknown> | null
  }): Promise<LocalMcpServer> {
    return transport.call("mcp_install_from_marketplace", {
      providerId: params.providerId,
      serverId: params.serverId,
      apps: params.apps,
      specOverride: params.specOverride ?? null,
      optionId: params.optionId ?? null,
      protocol: params.protocol ?? null,
      parameterValues: params.parameterValues ?? null,
    })
  }

  async function mcpUpsertLocalServer(params: {
    serverId: string
    spec: Record<string, unknown>
    apps: McpAppType[]
    /** The spec the editor loaded before the edit (omit for a new server): an
     * agent that keeps per-server settings of its own (Kiro) keeps them for
     * every field the edit left alone. */
    shownSpec?: Record<string, unknown> | null
  }): Promise<LocalMcpServer> {
    return transport.call("mcp_upsert_local_server", {
      serverId: params.serverId,
      spec: params.spec,
      apps: params.apps,
      shownSpec: params.shownSpec ?? null,
    })
  }

  async function mcpSetServerApps(
    serverId: string,
    apps: McpAppType[]
  ): Promise<LocalMcpServer | null> {
    return transport.call("mcp_set_server_apps", { serverId, apps })
  }

  async function mcpRemoveServer(
    serverId: string,
    apps?: McpAppType[] | null
  ): Promise<boolean> {
    return transport.call("mcp_remove_server", {
      serverId,
      apps: apps ?? null,
    })
  }

  // Folder history commands

  async function loadFolderHistory(): Promise<FolderHistoryEntry[]> {
    return transport.call("load_folder_history")
  }

  async function listRepositoryProjectIdentities(
    folderIds: number[]
  ): Promise<RepositoryProjectIdentityEntry[]> {
    return transport.call("list_repository_project_identities", { folderIds })
  }

  async function getFolder(folderId: number): Promise<FolderDetail> {
    return transport.call("get_folder", { folderId })
  }

  async function listAllConversations(params?: {
    folder_ids?: number[] | null
    agent_type?: AgentType | null
    search?: string | null
    sort_by?: string | null
    status?: string | null
    include_children?: boolean | null
  }): Promise<DbConversationSummary[]> {
    return transport.call("list_all_conversations", {
      folderIds: params?.folder_ids ?? null,
      agentType: params?.agent_type ?? null,
      search: params?.search ?? null,
      sortBy: params?.sort_by ?? null,
      status: params?.status ?? null,
      includeChildren: params?.include_children ?? null,
    })
  }

  async function listChildConversations(
    parentConversationId: number
  ): Promise<DbConversationSummary[]> {
    return transport.call("list_child_conversations", {
      parentConversationId,
    })
  }

  async function listOpenedTabs(): Promise<OpenedTabsSnapshot> {
    return transport.call("list_opened_tabs")
  }

  async function saveOpenedTabs(
    items: OpenedTab[],
    expectedVersion: number,
    origin: string
  ): Promise<SaveTabsOutcome> {
    return transport.call("save_opened_tabs", {
      items,
      expectedVersion,
      origin,
    })
  }

  async function listOpenFolderDetails(): Promise<FolderDetail[]> {
    return transport.call("list_open_folder_details")
  }

  async function listAllFolderDetails(): Promise<FolderDetail[]> {
    return transport.call("list_all_folder_details")
  }

  async function openFolderById(folderId: number): Promise<FolderDetail> {
    return transport.call("open_folder_by_id", { folderId })
  }

  async function removeFolderFromWorkspace(folderId: number): Promise<void> {
    return transport.call("remove_folder_from_workspace", { folderId })
  }

  async function listFolderGroups(): Promise<FolderGroupDetail[]> {
    return transport.call("list_folder_groups", {})
  }

  async function createFolderGroup(
    name: string,
    color?: FolderThemeColor
  ): Promise<FolderGroupDetail> {
    return transport.call("create_folder_group", { name, color })
  }

  /** Patch a group's name and/or color. An omitted field is left alone, so the
   *  rename dialog and the color picker never clobber each other. */
  async function updateFolderGroup(
    groupId: number,
    patch: { name?: string; color?: FolderThemeColor }
  ): Promise<FolderGroupDetail> {
    return transport.call("update_folder_group", { groupId, ...patch })
  }

  /** Delete a group. Member folders are NOT removed from the workspace — they
   *  return to the top level. */
  async function deleteFolderGroup(groupId: number): Promise<void> {
    return transport.call("delete_folder_group", { groupId })
  }

  /** Persist the whole sidebar layout after a drag. See {@link SidebarLayoutEntry}. */
  async function applySidebarLayout(
    entries: SidebarLayoutEntry[]
  ): Promise<void> {
    return transport.call("apply_sidebar_layout", { entries })
  }

  /** Move one folder into (`groupId`) or out of (`null`) a group, appending it to
   *  the target container. The context-menu path, which has no drop position. */
  async function setFolderGroup(
    folderId: number,
    groupId: number | null
  ): Promise<void> {
    return transport.call("set_folder_group", { folderId, groupId })
  }

  async function listConversationTags(): Promise<ConversationTagDetail[]> {
    return transport.call("list_conversation_tags", {})
  }

  /** A null folder makes a global tag; children resolve to their root family. */
  async function createConversationTag(args: {
    folderId: number | null
    name: string
    color: string
  }): Promise<ConversationTagDetail> {
    return transport.call("create_conversation_tag", args)
  }

  async function updateConversationTag(
    tagId: number,
    patch: { name?: string; color?: string }
  ): Promise<ConversationTagDetail> {
    return transport.call("update_conversation_tag", { tagId, ...patch })
  }

  async function deleteConversationTag(tagId: number): Promise<void> {
    return transport.call("delete_conversation_tag", { tagId })
  }

  async function reorderConversationTags(tagIds: number[]): Promise<void> {
    return transport.call("reorder_conversation_tags", { tagIds })
  }

  async function getConversationBranchTag(): Promise<ConversationBranchTag> {
    return transport.call("get_conversation_branch_tag", {})
  }

  async function updateConversationBranchTag(
    setting: ConversationBranchTag
  ): Promise<ConversationBranchTag> {
    return transport.call("update_conversation_branch_tag", {
      enabled: setting.enabled,
      color: setting.color,
    })
  }

  /** Apply a delta to the original conversation and return its fresh summary. */
  async function updateConversationTags(args: {
    conversationId: number
    add?: number[]
    remove?: number[]
  }): Promise<DbConversationSummary> {
    return transport.call("update_conversation_tags", {
      conversationId: args.conversationId,
      add: args.add ?? [],
      remove: args.remove ?? [],
    })
  }

  async function updateFolderColor(
    folderId: number,
    color: FolderThemeColor
  ): Promise<FolderDetail> {
    return transport.call("update_folder_color", { folderId, color })
  }

  async function updateFolderAlias(
    folderId: number,
    alias: string | null
  ): Promise<FolderDetail> {
    return transport.call("update_folder_alias", { folderId, alias })
  }

  async function updateFolderDefaultAgent(
    folderId: number,
    defaultAgentType: AgentType | null
  ): Promise<FolderDetail> {
    return transport.call("update_folder_default_agent", {
      folderId,
      defaultAgentType,
    })
  }

  async function importLocalConversations(
    folderId: number
  ): Promise<ImportResult> {
    return transport.call("import_local_conversations", { folderId })
  }

  /** Walk every local agent's session store and reconcile against the DB for the
   *  import picker. Slow (filesystem-bound); per-agent progress arrives on the
   *  `import-scan://progress` side-channel while this call is in flight. */
  async function scanImportableSessions(): Promise<ScanResult> {
    return transport.call("scan_importable_sessions", {})
  }

  /** Batch-import the selected scanned sessions. The backend re-walks the local
   *  stores (disk is the source of truth), creates or reopens each target folder,
   *  and broadcasts `folder://changed` + one `conversations://bulk-changed` so
   *  every window's sidebar converges. Rejected while another import runs. */
  async function importSelectedSessions(
    selections: SelectedSessionKey[]
  ): Promise<ImportSelectedResult> {
    return transport.call("import_selected_sessions", { selections })
  }

  /**
   * Fetch a conversation's detail, optionally windowed:
   * - `{ tailTurns }` — last N turns, start aligned to a user-round boundary
   * - `{ fromIndex }` — exact slice `turns[fromIndex..]` (window refresh)
   * No window → legacy full response (also what an old server returns for any
   * request; the windowed fields are then absent).
   */
  async function getFolderConversation(
    conversationId: number,
    window?: { tailTurns?: number; fromIndex?: number }
  ): Promise<DbConversationDetail> {
    return transport.call("get_folder_conversation", {
      conversationId,
      ...(window?.tailTurns != null ? { tailTurns: window.tailTurns } : {}),
      ...(window?.fromIndex != null ? { fromIndex: window.fromIndex } : {}),
    })
  }

  /** Fetch one page of older history ending just before `beforeIndex`. */
  async function getFolderConversationTurns(
    conversationId: number,
    beforeIndex: number,
    limit: number
  ): Promise<ConversationTurnsPage> {
    return transport.call("get_folder_conversation_turns", {
      conversationId,
      beforeIndex,
      limit,
    })
  }

  async function removeFolderFromHistory(path: string): Promise<void> {
    return transport.call("remove_folder_from_history", { path })
  }

  async function createFolderDirectory(path: string): Promise<void> {
    return transport.call("create_folder_directory", { path })
  }

  async function cloneRepository(
    url: string,
    targetDir: string,
    credentials?: GitCredentials | null
  ): Promise<void> {
    return transport.call("clone_repository", {
      url,
      targetDir,
      credentials: credentials ?? null,
    })
  }

  async function getGitBranch(path: string): Promise<string | null> {
    return transport.call("get_git_branch", { path })
  }

  async function getGitHead(path: string): Promise<GitHeadInfo> {
    return transport.call("get_git_head", { path })
  }

  async function gitInit(path: string): Promise<void> {
    return transport.call("git_init", { path })
  }

  async function gitPull(
    path: string,
    credentials?: GitCredentials | null
  ): Promise<GitPullResult> {
    return transport.call("git_pull", {
      path,
      credentials: credentials ?? null,
    })
  }

  async function gitStartPullMerge(
    path: string,
    upstreamCommit?: string | null
  ): Promise<void> {
    return transport.call("git_start_pull_merge", { path, upstreamCommit })
  }

  async function gitHasMergeHead(path: string): Promise<boolean> {
    return transport.call("git_has_merge_head", { path })
  }

  async function gitFetch(
    path: string,
    credentials?: GitCredentials | null
  ): Promise<string> {
    return transport.call("git_fetch", {
      path,
      credentials: credentials ?? null,
    })
  }

  /**
   * Update a branch WITHOUT checking it out. The checked-out branch falls back to
   * a normal pull (so a conflict can still come back on `conflict`); any other
   * local branch is fast-forwarded from its upstream, and a remote branch
   * (`isRemote`, e.g. `origin/main`) only advances its remote-tracking ref.
   */
  async function gitUpdateBranch(
    path: string,
    branch: string,
    isRemote: boolean,
    credentials?: GitCredentials | null
  ): Promise<GitPullResult> {
    return transport.call("git_update_branch", {
      path,
      branch,
      isRemote,
      credentials: credentials ?? null,
    })
  }

  /** `branch` omitted (or null) reports on the checked-out branch. */
  async function gitPushInfo(
    path: string,
    branch?: string | null
  ): Promise<GitPushInfo> {
    return transport.call("git_push_info", {
      path,
      branch: branch ?? null,
    })
  }

  /**
   * Push a branch. `branch` omitted (or null) pushes the checked-out one; naming
   * one pushes it without checking it out (`git push <remote> <branch>`).
   */
  async function gitPush(
    path: string,
    remote?: string | null,
    credentials?: GitCredentials | null,
    folderId?: number | null,
    branch?: string | null
  ): Promise<GitPushResult> {
    return transport.call("git_push", {
      path,
      remote: remote ?? null,
      branch: branch ?? null,
      credentials: credentials ?? null,
      folderId: folderId ?? null,
    })
  }

  async function gitNewBranch(
    path: string,
    branchName: string,
    startPoint?: string
  ): Promise<void> {
    return transport.call("git_new_branch", {
      path,
      branchName,
      startPoint: startPoint ?? null,
    })
  }

  async function gitWorktreeAdd(
    path: string,
    branchName: string,
    worktreePath: string,
    base?: string | null
  ): Promise<string | null> {
    // The path the worktree was created at: an extension's
    // `worktree.create.before` may choose another (extensions plan §7.6).
    // `null` from a server older than that. `base`: what the branch starts
    // from (a commit or ref); omitted = HEAD.
    return transport.call<string | null>("git_worktree_add", {
      path,
      branchName,
      worktreePath,
      ...(base ? { base } : {}),
    })
  }

  async function gitCheckout(path: string, branchName: string): Promise<void> {
    return transport.call("git_checkout", { path, branchName })
  }

  async function gitListBranches(path: string): Promise<string[]> {
    return transport.call("git_list_branches", { path })
  }

  async function gitListAllBranches(path: string): Promise<GitBranchList> {
    return transport.call("git_list_all_branches", { path })
  }

  async function gitMerge(
    path: string,
    branchName: string
  ): Promise<GitMergeResult> {
    return transport.call("git_merge", { path, branchName })
  }

  async function gitRebase(
    path: string,
    branchName: string
  ): Promise<GitRebaseResult> {
    return transport.call("git_rebase", { path, branchName })
  }

  async function gitDeleteBranch(
    path: string,
    branchName: string,
    force: boolean = false
  ): Promise<string> {
    return transport.call("git_delete_branch", {
      path,
      branchName,
      force,
    })
  }

  /**
   * Remove the worktree that has `branchName` checked out — the only way such a
   * branch can be deleted, since git refuses `branch -d` while a worktree holds
   * the ref. `deleteBranch` also takes the branch and the worktree's workspace
   * folder (its sessions move to the repo folder); `force` discards uncommitted
   * work in the worktree and force-deletes an unmerged branch.
   *
   * `sourceFolderId` is the folder the caller acts from — it only supplies the
   * re-parent target when the worktree folder has no recorded root.
   */
  async function gitRemoveWorktree(
    path: string,
    branchName: string,
    sourceFolderId: number,
    deleteBranch: boolean,
    force: boolean = false
  ): Promise<GitWorktreeRemoval> {
    return transport.call("git_remove_worktree", {
      path,
      branchName,
      sourceFolderId,
      deleteBranch,
      force,
    })
  }

  async function gitDeleteRemoteBranch(
    path: string,
    remote: string,
    branch: string,
    credentials?: GitCredentials | null
  ): Promise<void> {
    return transport.call("git_delete_remote_branch", {
      path,
      remote,
      branch,
      credentials: credentials ?? null,
    })
  }

  async function gitListConflicts(path: string): Promise<string[]> {
    return transport.call("git_list_conflicts", { path })
  }

  async function gitConflictFileVersions(
    path: string,
    file: string
  ): Promise<GitConflictFileVersions> {
    return transport.call("git_conflict_file_versions", { path, file })
  }

  async function gitResolveConflict(
    path: string,
    file: string,
    content: string
  ): Promise<void> {
    return transport.call("git_resolve_conflict", { path, file, content })
  }

  async function gitAbortOperation(
    path: string,
    operation: string
  ): Promise<void> {
    return transport.call("git_abort_operation", { path, operation })
  }

  async function gitContinueOperation(
    path: string,
    operation: string
  ): Promise<void> {
    return transport.call("git_continue_operation", { path, operation })
  }

  function reserveAppWindow(name: string): void {
    appWindowReservations.set(name, (appWindowReservations.get(name) ?? 0) + 1)
  }

  /** Drops one reservation and reports how many remain for that name. */
  function releaseAppWindow(name: string): number {
    const remaining = Math.max(0, (appWindowReservations.get(name) ?? 1) - 1)
    if (remaining > 0) appWindowReservations.set(name, remaining)
    else appWindowReservations.delete(name)
    return remaining
  }

  /**
   * True while a window still shows the blank placeholder we reserved — i.e. it
   * holds nothing worth keeping. Reading `location` on a cross-origin window
   * throws; such a window is not one of ours, so treat it as occupied.
   */
  function isBlankAppWindow(win: Window): boolean {
    try {
      return win.location.href === "about:blank"
    } catch {
      return false
    }
  }

  /**
   * Open a same-origin app window (commit / push / settings / …) whose target
   * path is only known after a backend round trip.
   *
   * The window must be RESERVED inside the click's own call stack: in web mode
   * that round trip is a real HTTP request, far longer than any browser's
   * user-activation window, so calling `window.open(path)` after the await is
   * reliably swallowed by the popup blocker. (Issue #410 is the markdown-link
   * variant of the same bug, where the gap was only a microtask.)
   *
   * Reserving with an EMPTY url is what makes this safe to retrofit: an empty
   * url never navigates, so a name that already maps to an open window is simply
   * handed back — preserving today's reuse-by-name behaviour, which
   * `openPushWindow` relies on to retarget an already-open push window. And
   * because no window features are passed, a `null` return really does mean
   * "blocked" here, unlike the `noreferrer` popups in ai-elements/link-safety.tsx
   * (those return null even on success).
   */
  async function openAppWindow(
    name: string,
    resolvePath: () => Promise<{ path: string }>
  ): Promise<void> {
    if (remoteConnectionId !== null)
      name = `remote-${remoteConnectionId}-${name}`
    // Inside the relay Shell the page replaces the app in the Shell's frame:
    // nothing to reserve, and no popup to be blocked.
    if (opensAppPagesInPlace()) {
      const { path } = await resolvePath()
      openAppPath(path, name)
      return
    }
    const win = window.open("", name)
    if (!win) {
      throw new Error(
        "Popup blocked by the browser. Allow popups for this site and try again."
      )
    }

    reserveAppWindow(name)
    try {
      const { path } = await resolvePath()
      win.location.href = path
    } catch (error) {
      // Tear the placeholder down only once nothing else is waiting on this name
      // AND nobody has navigated it meanwhile: a concurrent request for the same
      // window may still succeed, and it shares this exact window. Checking for
      // the blank placeholder (rather than remembering "I created it") is also
      // what keeps a window the user already had open — which always carries a
      // real document — from being closed by an unrelated failure.
      if (releaseAppWindow(name) === 0 && isBlankAppWindow(win)) win.close()
      throw error
    }
    releaseAppWindow(name)
  }

  async function openMergeWindow(
    folderId: number,
    operation: string,
    upstreamCommit?: string | null
  ): Promise<void> {
    const locale = getCurrentEffectiveAppLocale()
    if (isDesktop()) {
      return shellTransport().call("open_merge_window", {
        folderId,
        operation,
        upstreamCommit: upstreamCommit ?? null,
        locale,
        remoteConnectionId,
        ...(configRevision ? { configRevision } : {}),
      })
    }
    return openAppWindow(`merge-${folderId}`, () =>
      transport.call<{ path: string }>("open_merge_window", {
        folderId,
        operation,
        upstreamCommit: upstreamCommit ?? null,
        locale,
      })
    )
  }

  async function openStashWindow(folderId: number): Promise<void> {
    const locale = getCurrentEffectiveAppLocale()
    if (isDesktop()) {
      return shellTransport().call("open_stash_window", {
        folderId,
        locale,
        remoteConnectionId,
        ...(configRevision ? { configRevision } : {}),
      })
    }
    return openAppWindow(`stash-${folderId}`, () =>
      transport.call<{ path: string }>("open_stash_window", {
        folderId,
        locale,
      })
    )
  }

  /** `branch` preselects the push target; omitted means the checked-out branch. */
  async function openPushWindow(
    folderId: number,
    branch?: string | null
  ): Promise<void> {
    const locale = getCurrentEffectiveAppLocale()
    if (isDesktop()) {
      return shellTransport().call("open_push_window", {
        folderId,
        locale,
        remoteConnectionId,
        ...(configRevision ? { configRevision } : {}),
        branch: branch ?? null,
      })
    }
    // Reusing the window NAME navigates an already-open push window to the new
    // URL, so the preselected branch applies there too (the desktop path gets the
    // same effect from the `push://retarget-branch` event).
    return openAppWindow(`push-${folderId}`, () =>
      transport.call<{ path: string }>("open_push_window", {
        folderId,
        locale,
        branch: branch ?? null,
      })
    )
  }

  async function gitStashPush(
    path: string,
    message?: string,
    keepIndex?: boolean
  ): Promise<string> {
    return transport.call("git_stash_push", {
      path,
      message: message ?? null,
      keepIndex: keepIndex ?? false,
    })
  }

  async function gitStashPop(path: string, stashRef?: string): Promise<string> {
    return transport.call("git_stash_pop", {
      path,
      stashRef: stashRef ?? null,
    })
  }

  async function gitStashList(path: string): Promise<GitStashEntry[]> {
    return transport.call("git_stash_list", { path })
  }

  async function gitStashApply(
    path: string,
    stashRef: string
  ): Promise<string> {
    return transport.call("git_stash_apply", { path, stashRef })
  }

  async function gitStashDrop(path: string, stashRef: string): Promise<string> {
    return transport.call("git_stash_drop", { path, stashRef })
  }

  async function gitStashClear(path: string): Promise<string> {
    return transport.call("git_stash_clear", { path })
  }

  async function gitStashShow(
    path: string,
    stashRef: string
  ): Promise<GitStatusEntry[]> {
    return transport.call("git_stash_show", { path, stashRef })
  }

  async function gitListRemotes(path: string): Promise<GitRemote[]> {
    return transport.call("git_list_remotes", { path })
  }

  async function gitFetchRemote(
    path: string,
    name: string,
    credentials?: GitCredentials | null
  ): Promise<string> {
    return transport.call("git_fetch_remote", {
      path,
      name,
      credentials: credentials ?? null,
    })
  }

  async function gitAddRemote(
    path: string,
    name: string,
    url: string
  ): Promise<void> {
    await transport.call("git_add_remote", { path, name, url })
    binding.onRepositoryRemotesChanged?.(path)
  }

  async function gitRemoveRemote(path: string, name: string): Promise<void> {
    await transport.call("git_remove_remote", { path, name })
    binding.onRepositoryRemotesChanged?.(path)
  }

  async function gitSetRemoteUrl(
    path: string,
    name: string,
    url: string
  ): Promise<void> {
    await transport.call("git_set_remote_url", { path, name, url })
    binding.onRepositoryRemotesChanged?.(path)
  }

  async function gitStatus(
    path: string,
    showAllUntracked?: boolean
  ): Promise<GitStatusEntry[]> {
    return transport.call("git_status", {
      path,
      showAllUntracked: showAllUntracked ?? null,
    })
  }

  async function gitDiff(path: string, file?: string): Promise<string> {
    return transport.call("git_diff", { path, file: file ?? null })
  }

  async function gitDiffWithBranch(
    path: string,
    branch: string,
    file?: string
  ): Promise<string> {
    return transport.call("git_diff_with_branch", {
      path,
      branch,
      file: file ?? null,
    })
  }

  async function gitShowDiff(
    path: string,
    commit: string,
    file?: string
  ): Promise<string> {
    return transport.call("git_show_diff", {
      path,
      commit,
      file: file ?? null,
    })
  }

  async function gitShowFile(
    path: string,
    file: string,
    refName?: string
  ): Promise<string> {
    return transport.call("git_show_file", {
      path,
      file,
      refName: refName ?? null,
    })
  }

  async function gitShowFileBase64(
    path: string,
    file: string,
    refName?: string,
    maxBytes?: number
  ): Promise<GitBlobBase64> {
    return transport.call("git_show_file_base64", {
      path,
      file,
      refName: refName ?? null,
      maxBytes: maxBytes ?? null,
    })
  }

  async function gitIsTracked(path: string, file: string): Promise<boolean> {
    return transport.call("git_is_tracked", { path, file })
  }

  async function gitCommit(
    path: string,
    message: string,
    files: string[],
    folderId?: number | null
  ): Promise<GitCommitResult> {
    return transport.call("git_commit", {
      path,
      message,
      files,
      folderId: folderId ?? null,
    })
  }

  async function gitRollbackFile(path: string, file: string): Promise<void> {
    return transport.call("git_rollback_file", { path, file })
  }

  async function gitAddFiles(path: string, files: string[]): Promise<void> {
    return transport.call("git_add_files", { path, files })
  }

  // Window management commands

  // ─── Workspace folder links (multi-folder workspace) ───

  /** Links currently registered for `folderId`, with their live on-disk status. */
  async function listFolderLinks(
    folderId: number
  ): Promise<FolderLinkDetail[]> {
    return transport.call("list_folder_links", { folderId })
  }

  /**
   * Dry run: what names the picked directories would get and which ones would be
   * skipped. Resolved server-side against the real filesystem, so the dialog can
   * show the final names before anything is created.
   */
  async function previewFolderLinks(
    folderId: number,
    paths: string[]
  ): Promise<FolderLinkPlan[]> {
    return transport.call("preview_folder_links", { folderId, paths })
  }

  /**
   * Create the links. Entries that can't be linked are skipped rather than
   * failing the batch — the result is what actually landed.
   */
  async function createFolderLinks(
    folderId: number,
    items: FolderLinkRequestItem[],
    gitExclude = true
  ): Promise<FolderLinkDetail[]> {
    return transport.call("create_folder_links", {
      folderId,
      items,
      gitExclude,
    })
  }

  /** Rename a link (moves the symlink; the target is untouched). */
  async function renameFolderLink(
    linkId: number,
    newName: string
  ): Promise<FolderLinkDetail> {
    return transport.call("rename_folder_link", { linkId, newName })
  }

  /** Recreate the symlink for a link whose on-disk entry went missing. */
  async function repairFolderLink(linkId: number): Promise<FolderLinkDetail> {
    return transport.call("repair_folder_link", { linkId })
  }

  /**
   * Drop a link. With `deleteLink` the symlink is removed from the workspace
   * root; the directory it pointed at is never touched.
   */
  async function removeFolderLink(
    linkId: number,
    deleteLink = true
  ): Promise<void> {
    return transport.call("remove_folder_link", { linkId, deleteLink })
  }

  /** Every canvas, most recently edited first, each with its node count and a
   *  thumbnail's worth of node footprints. */
  async function canvasListBoards(): Promise<CanvasBoardSummary[]> {
    return transport.call("canvas_list_boards", {})
  }

  async function canvasCreateBoard(
    input: CreateCanvasBoardInput
  ): Promise<CanvasBoard> {
    return transport.call("canvas_create_board", { input })
  }

  async function canvasUpdateBoard(
    boardId: number,
    patch: CanvasBoardPatchInput
  ): Promise<CanvasBoard> {
    return transport.call("canvas_update_board", { boardId, patch })
  }

  /** Delete a board and everything on it (terminal cards' shells included). The
   *  value is the ids of the nodes removed. Idempotent: a board already gone is a
   *  success with an empty list. */
  async function canvasDeleteBoard(
    boardId: number
  ): Promise<CanvasMutation<number[]>> {
    return transport.call("canvas_delete_board", { boardId })
  }

  /** One board's node set plus the (global) revision it was read at. A board
   *  that no longer exists rejects with `not_found`. */
  async function canvasListNodes(boardId: number): Promise<CanvasSnapshot> {
    return transport.call("canvas_list_nodes", { boardId })
  }

  /** Place a node on a board. The board is its own argument rather than a field
   *  of `input`: the node menus build the input without knowing which board
   *  they are on, and the board view is what supplies it. */
  async function canvasCreateNode(
    boardId: number,
    input: CreateCanvasNodeInput
  ): Promise<CanvasMutation<CanvasNode>> {
    return transport.call("canvas_create_node", {
      input: { ...input, boardId },
    })
  }

  /** "Collect these conversations into a region": the region write, its member
   *  list and the deletion of the pinned cards it absorbed, as ONE transaction and
   *  ONE revision. Doing it as create + N × memberAdd + M × delete would spray a
   *  dozen events for one gesture and make every intermediate state observable. */
  async function canvasGroupIntoRegion(
    boardId: number,
    input: GroupIntoRegionInput
  ): Promise<CanvasMutation<GroupIntoRegionResult>> {
    return transport.call("canvas_group_into_region", {
      input: { ...input, boardId },
    })
  }

  async function canvasUpdateNode(
    nodeId: number,
    patch: CanvasNodePatchInput
  ): Promise<CanvasMutation<CanvasNode>> {
    return transport.call("canvas_update_node", { nodeId, patch })
  }

  /** Batch position write (drag drop, auto-arrange): one revision bump, one
   *  event, however many nodes moved. The value echoes the moves as actually
   *  written — clamped, deleted-node ghosts dropped — apply THAT optimistically,
   *  not the request. */
  async function canvasMoveNodes(
    moves: CanvasNodeMovePayload[]
  ): Promise<CanvasMutation<CanvasNodeMovePayload[]>> {
    return transport.call("canvas_move_nodes", { moves })
  }

  /** Drag a member card out of a region onto open canvas. Custom regions MOVE
   *  the membership (stale retries reject as not_found); folder/agent regions
   *  COPY. One transaction, one event either way. */
  async function canvasDetachMember(
    regionId: number,
    conversationId: number,
    x: number,
    y: number
  ): Promise<CanvasMutation<CanvasNode>> {
    return transport.call("canvas_detach_member", {
      regionId,
      conversationId,
      x,
      y,
    })
  }

  async function canvasDeleteNode(
    nodeId: number
  ): Promise<CanvasMutation<null>> {
    return transport.call("canvas_delete_node", { nodeId })
  }

  /** Delete a whole multi-selection in one transaction and one `pruned` event.
   *  The value is the ids ACTUALLY deleted (ghosts dropped) — apply that. */
  async function canvasDeleteNodes(
    nodeIds: number[]
  ): Promise<CanvasMutation<number[]>> {
    return transport.call("canvas_delete_nodes", { nodeIds })
  }

  async function openFolder(path: string): Promise<FolderDetail> {
    return transport.call("open_folder", { path })
  }

  /** Open a file or directory in Visual Studio Code on the workspace host. */
  async function openInCode(path: string): Promise<void> {
    return transport.call("open_in_code", { path })
  }

  /**
   * Open a freshly created git worktree directory as a folder, recording the root
   * folder it descends from (`sourceFolderId` is the folder the worktree was
   * created from; the backend flattens to the root). Lets the worktree folder be
   * merged under its parent in the sidebar.
   */
  async function openWorktreeFolder(
    path: string,
    sourceFolderId: number
  ): Promise<FolderDetail> {
    return transport.call("open_worktree_folder", { path, sourceFolderId })
  }

  /**
   * Resolve where `branch` is checked out across the repo's worktrees. Returns the
   * canonical worktree path (or null if the branch isn't checked out anywhere) and
   * the registered folder id owning that path (or null for an external worktree).
   * Path matching is canonicalized on the host that runs git, so it is correct for
   * symlinked and remote-workspace paths the webview cannot resolve.
   */
  async function resolveWorktreeFolder(
    repoPath: string,
    branch: string
  ): Promise<WorktreeResolution> {
    return transport.call("resolve_worktree_folder", { repoPath, branch })
  }

  async function openCommitWindow(folderId: number): Promise<void> {
    const locale = getCurrentEffectiveAppLocale()
    if (isDesktop()) {
      return shellTransport().call("open_commit_window", {
        folderId,
        locale,
        remoteConnectionId,
        ...(configRevision ? { configRevision } : {}),
      })
    }
    return openAppWindow(`commit-${folderId}`, () =>
      transport.call<{ path: string }>("open_commit_window", {
        folderId,
        locale,
      })
    )
  }

  async function openSettingsWindow(
    section?: SettingsSection,
    options?: OpenSettingsWindowOptions
  ): Promise<void> {
    const locale = getCurrentEffectiveAppLocale()
    if (isDesktop()) {
      return shellTransport().call("open_settings_window", {
        section: section ?? null,
        agentType: options?.agentType ?? null,
        locale,
        remoteConnectionId,
        ...(configRevision ? { configRevision } : {}),
      })
    }
    // The phone UI has no Settings window: its Settings tab opens the page.
    const agentType = options?.agentType ?? null
    if (openInMobileSettings({ section: section ?? null, agentType })) return
    // Web mode: open in new window
    return openAppWindow(`settings-${section ?? "general"}`, () =>
      transport.call<{ path: string }>("open_settings_window", {
        section: section ?? null,
        agentType: options?.agentType ?? null,
        locale,
      })
    )
  }

  async function openImportSessionsWindow(
    options?: OpenImportSessionsWindowOptions
  ): Promise<void> {
    const focusPath = options?.focusPath ?? null
    if (isDesktop()) {
      return shellTransport().call("open_import_sessions_window", {
        focusPath,
        locale: getCurrentEffectiveAppLocale(),
        remoteConnectionId,
        ...(configRevision ? { configRevision } : {}),
      })
    }
    return openAppWindow("import-sessions", () =>
      transport.call<{ path: string }>("open_import_sessions_window", {
        focusPath,
      })
    )
  }

  async function openProjectBootWindow(source?: string): Promise<void> {
    if (isDesktop()) {
      return shellTransport().call("open_project_boot_window", {
        source,
        locale: getCurrentEffectiveAppLocale(),
        remoteConnectionId,
        ...(configRevision ? { configRevision } : {}),
      })
    }
    if (typeof window !== "undefined") {
      openAppPath("/project-boot", "project-boot")
    }
  }

  async function openFolderInWorkspace(path: string): Promise<FolderDetail> {
    return transport.call("open_folder_in_workspace", { path })
  }

  async function detectPackageManager(
    name: string
  ): Promise<PackageManagerInfo> {
    return transport.call("detect_package_manager", { name })
  }

  async function createShadcnProject(params: {
    projectName: string
    template: string
    presetCode: string
    packageManager: string
    targetDir: string
  }): Promise<string> {
    return transport.call("create_shadcn_project", {
      projectName: params.projectName,
      template: params.template,
      presetCode: params.presetCode,
      packageManager: params.packageManager,
      targetDir: params.targetDir,
    })
  }

  /**
   * Detect, per codeg-supported agent, whether the HyperFrames skills are already
   * installed globally. Cheap filesystem check, so no long timeout is needed.
   */
  async function detectHyperframesSkills(): Promise<HyperframesSkillAgent[]> {
    return transport.call(
      "detect_hyperframes_skills",
      {},
      { timeoutMs: 30_000 }
    )
  }

  /**
   * Install the HyperFrames agent skills globally (symlinked) for the given
   * agents. Clones from GitHub, so allow a few minutes. Re-running is idempotent
   * (acts as an update for agents that already have the skills).
   */
  async function installHyperframesSkills(agents: string[]): Promise<void> {
    await transport.call(
      "install_hyperframes_skills",
      { agents },
      { timeoutMs: 600_000 }
    )
  }

  async function createHyperframesProject(params: {
    projectName: string
    example: string
    resolution: string
    packageManager: string
    targetDir: string
  }): Promise<string> {
    return transport.call(
      "create_hyperframes_project",
      {
        projectName: params.projectName,
        example: params.example,
        resolution: params.resolution,
        packageManager: params.packageManager,
        targetDir: params.targetDir,
      },
      { timeoutMs: 600_000 }
    )
  }

  // Conversation CRUD commands

  async function createConversation(
    folderId: number,
    agentType: AgentType,
    title?: string,
    academicPaperId?: string
  ): Promise<number> {
    return transport.call("create_conversation", {
      folderId,
      agentType,
      title: title ?? null,
      ...(academicPaperId ? { academicPaperId } : {}),
    })
  }

  /**
   * Create an ask conversation ("ask about this selection") in `folderId` — the
   * folder its agent is running in — as a child of `parentConversationId`
   * (`kind: "ask"`), so the sidebar nests it under that conversation and its
   * Session Details lists it. Asking from inside an ask conversation links to
   * that one's main conversation.
   */
  async function createAskConversation(
    parentConversationId: number,
    folderId: number,
    agentType: AgentType,
    title?: string
  ): Promise<CreateAskConversationResult> {
    return transport.call("create_ask_conversation", {
      parentConversationId,
      folderId,
      agentType,
      title: title ?? null,
    })
  }

  /** The ask conversations of `parentConversationId`, newest first. */
  async function listAskConversations(
    parentConversationId: number
  ): Promise<DbConversationSummary[]> {
    return transport.call("list_ask_conversations", {
      parentConversationId,
    })
  }

  /** The check conversations of `parentConversationId` — the personal agent
   *  checking a message of it — newest first. */
  async function listCheckConversations(
    parentConversationId: number
  ): Promise<DbConversationSummary[]> {
    return transport.call("list_check_conversations", {
      parentConversationId,
    })
  }

  /** Turn an ask (or check) conversation into an ordinary one (it becomes a
   *  root of the sidebar). */
  async function detachAskConversation(conversationId: number): Promise<void> {
    return transport.call("detach_ask_conversation", { conversationId })
  }

  /**
   * Create a folderless "chat mode" conversation. The backend lazily creates a
   * dated per-conversation scratch dir and a dedicated hidden chat folder
   * backing it, then the conversation. Returns the new conversation id plus that
   * folder so the caller can seed `allFolders` (cwd / active-folder) immediately.
   */
  async function createChatConversation(
    agentType: AgentType,
    title?: string,
    // Reuse a scratch dir already minted by `createChatDir` (eager connect) so the
    // ACP cwd never moves across the first send; omit to let the backend mint one.
    existingDir?: string,
    academicPaperId?: string
  ): Promise<CreateChatConversationResult> {
    return transport.call("create_chat_conversation", {
      agentType,
      title: title ?? null,
      ...(academicPaperId ? { academicPaperId } : {}),
      existingDir: existingDir ?? null,
    })
  }

  /**
   * Eagerly create a chat-mode scratch directory (filesystem only — no DB rows)
   * and return its path, so a chat draft can connect ACP at a real cwd the instant
   * "no-folder mode" is selected, before any first prompt.
   */
  async function createChatDir(): Promise<CreateChatDirResult> {
    return transport.call("create_chat_dir", {})
  }

  async function updateConversationStatus(
    conversationId: number,
    status: string
  ): Promise<void> {
    return transport.call("update_conversation_status", {
      conversationId,
      status,
    })
  }

  async function updateConversationTitle(
    conversationId: number,
    title: string
  ): Promise<void> {
    return transport.call("update_conversation_title", {
      conversationId,
      title,
    })
  }

  async function updateConversationPinned(
    conversationId: number,
    pinned: boolean
  ): Promise<void> {
    return transport.call("update_conversation_pinned", {
      conversationId,
      pinned,
    })
  }

  /** The phone UI's inbox, as `inbox://changed` publishes it. */
  async function getInboxSummary(): Promise<InboxSummary> {
    return transport.call("get_inbox_summary")
  }

  /** The user saw the turn that ended at `seenTurnEndedAt` (the summary's
   *  `turn_ended_at` as shown): move the read watermark up to it. A late or
   *  repeated report is a no-op; a move is broadcast as a `read` change. */
  async function markConversationRead(
    conversationId: number,
    seenTurnEndedAt: number
  ): Promise<void> {
    return transport.call("mark_conversation_read", {
      conversationId,
      seenTurnEndedAt,
    })
  }

  async function deleteConversation(conversationId: number): Promise<void> {
    return transport.call("delete_conversation", { conversationId })
  }

  /**
   * Move conversations to another open project folder. From the next message on
   * the agent works in the target folder; the history is untouched. Each
   * conversation is judged on its own — see {@link MoveConversationsResult} —
   * and the call rejects only for an invalid target.
   */
  async function moveConversations(
    conversationIds: number[],
    targetFolderId: number
  ): Promise<MoveConversationsResult> {
    return transport.call("move_conversations", {
      conversationIds,
      targetFolderId,
    })
  }

  // Folder command management

  async function listFolderCommands(
    folderId: number
  ): Promise<FolderCommand[]> {
    // `includeLocal` tells the host this client knows `run_local`; it withholds
    // such commands from older clients, which would run them in its terminal.
    return transport.call("list_folder_commands", {
      folderId,
      includeLocal: true,
    })
  }

  async function createFolderCommand(
    folderId: number,
    name: string,
    command: string,
    runLocal: boolean
  ): Promise<FolderCommand> {
    return transport.call("create_folder_command", {
      folderId,
      name,
      command,
      runLocal,
    })
  }

  async function updateFolderCommand(
    id: number,
    name?: string,
    command?: string,
    sortOrder?: number,
    runLocal?: boolean
  ): Promise<FolderCommand> {
    return transport.call("update_folder_command", {
      id,
      name: name ?? null,
      command: command ?? null,
      sortOrder: sortOrder ?? null,
      runLocal: runLocal ?? null,
      includeLocal: true,
    })
  }

  async function deleteFolderCommand(id: number): Promise<void> {
    return transport.call("delete_folder_command", { id })
  }

  async function reorderFolderCommands(
    folderId: number,
    ids: number[]
  ): Promise<void> {
    return transport.call("reorder_folder_commands", { folderId, ids })
  }

  async function bootstrapFolderCommandsFromPackageJson(
    folderId: number,
    folderPath: string
  ): Promise<FolderCommand[]> {
    return transport.call("bootstrap_folder_commands_from_package_json", {
      folderId,
      folderPath,
      includeLocal: true,
    })
  }

  // Quick message management

  async function quickMessagesList(): Promise<QuickMessage[]> {
    return transport.call("quick_messages_list")
  }

  async function quickMessagesCreate(params: {
    title: string
    content: string
  }): Promise<QuickMessage> {
    return transport.call("quick_messages_create", {
      title: params.title,
      content: params.content,
    })
  }

  async function quickMessagesUpdate(params: {
    id: number
    title?: string
    content?: string
  }): Promise<QuickMessage> {
    return transport.call("quick_messages_update", {
      id: params.id,
      title: params.title ?? null,
      content: params.content ?? null,
    })
  }

  async function quickMessagesDelete(id: number): Promise<void> {
    return transport.call("quick_messages_delete", { id })
  }

  async function quickMessagesReorder(ids: number[]): Promise<void> {
    return transport.call("quick_messages_reorder", { ids })
  }

  // Token usage dashboard

  async function tokenUsageReport(
    filter: TokenUsageFilter
  ): Promise<TokenUsageReport> {
    return transport.call("token_usage_report", { filter })
  }

  async function tokenUsageFacets(): Promise<TokenUsageFacets> {
    return transport.call("token_usage_facets")
  }

  async function tokenUsageStatus(): Promise<TokenUsageSyncStatus> {
    return transport.call("token_usage_status")
  }

  /** `full` drops every stored fact and re-parses every transcript — the escape
   *  hatch for a session file the agent's own CLI grew behind codeg's back. */
  async function tokenUsageSync(
    mode: "incremental" | "full" = "incremental"
  ): Promise<TokenUsageSyncResult> {
    return transport.call("token_usage_sync", { mode })
  }

  // Automations

  async function automationList(): Promise<Automation[]> {
    return transport.call("automation_list")
  }

  async function automationGet(id: number): Promise<Automation> {
    return transport.call("automation_get", { id })
  }

  async function automationRuns(
    automationId: number,
    limit = 100
  ): Promise<AutomationRun[]> {
    return transport.call("automation_runs", { automationId, limit })
  }

  async function automationCreate(draft: AutomationDraft): Promise<Automation> {
    return transport.call("automation_create", { draft })
  }

  async function automationUpdate(
    id: number,
    draft: AutomationDraft
  ): Promise<Automation> {
    return transport.call("automation_update", { id, draft })
  }

  async function automationSetEnabled(
    id: number,
    enabled: boolean
  ): Promise<Automation> {
    return transport.call("automation_set_enabled", { id, enabled })
  }

  async function automationDelete(id: number): Promise<void> {
    return transport.call("automation_delete", { id })
  }

  async function automationMarkSeen(): Promise<void> {
    return transport.call("automation_mark_seen")
  }

  /** Authoritative "next run" preview — same evaluator as the scheduler. Returns
   *  an ISO timestamp, or null if the cron has no future occurrence. */
  async function automationComputeNextRun(
    cron: string,
    timezone: string
  ): Promise<string | null> {
    return transport.call("automation_compute_next_run", { cron, timezone })
  }

  /** Fire an automation immediately, bypassing its schedule. Returns the run id. */
  async function automationRunNow(automationId: number): Promise<number> {
    return transport.call("automation_run_now", { automationId })
  }

  /** Cancel an in-flight (or clear a wedged) run. */
  async function automationCancelRun(runId: number): Promise<void> {
    return transport.call("automation_cancel_run", { runId })
  }

  // Work tasks

  async function workTaskList(
    folderId?: number | null,
    ids?: readonly number[]
  ): Promise<WorkTask[]> {
    return transport.call("work_task_list", {
      folderId: folderId ?? null,
      ...(ids ? { ids } : {}),
    })
  }

  async function workTaskGet(id: number): Promise<WorkTask> {
    return transport.call("work_task_get", { id })
  }

  async function workTaskEvents(
    taskId: number,
    limit = 500
  ): Promise<WorkTaskEvent[]> {
    return transport.call("work_task_events", { taskId, limit })
  }

  /**
   * Drop an uploaded image's base64 from a task's blocks in every mode where the
   * call leaves through an HTTP body, the same rule (and the same helper) a chat
   * send follows: the bytes already live in the uploads dir, and the engine's
   * dispatch re-inlines them from the uri (`acp::prompt_hydration`) when the task
   * eventually runs.
   */
  function stripUploadedTaskBlocks(
    blocks: PromptInputBlock[] | null | undefined
  ): PromptInputBlock[] {
    if (!blocks || blocks.length === 0) return []
    return stripUploadedImagePayloads(
      blocks,
      !isDesktop() || remoteConnectionId !== null
    )
  }

  async function workTaskCreate(draft: WorkTaskDraft): Promise<WorkTask> {
    return transport.call("work_task_create", {
      draft: { ...draft, config: stripUploadedTaskConfig(draft.config) },
    })
  }

  /** {@link stripUploadedTaskBlocks} over a whole task config. */
  function stripUploadedTaskConfig(config: WorkTaskConfig): WorkTaskConfig {
    return {
      ...config,
      prompt_blocks: stripUploadedTaskBlocks(config.prompt_blocks),
    }
  }

  async function workTaskUpdate(
    id: number,
    draft: WorkTaskDraft,
    /** How the server treats the selector tuple (codeg#1179): untouched keeps
     *  the CURRENT row's, reset re-resolves the folder's task settings now.
     *  Older servers ignore both and apply the draft as sent. */
    flags?: {
      selectionUntouched?: boolean
      selectionReset?: boolean
      /** Only the selector tuple changes; refused if the task's title, folder
       *  or brief moved since the dialog opened. */
      selectorOnly?: boolean
    }
  ): Promise<WorkTask> {
    return transport.call("work_task_update", {
      id,
      draft: { ...draft, config: stripUploadedTaskConfig(draft.config) },
      selectionUntouched: flags?.selectionUntouched ?? false,
      selectionReset: flags?.selectionReset ?? false,
      selectorOnly: flags?.selectorOnly ?? false,
    })
  }

  /** Persist the pending column's drag order (index → sort_order). */
  async function workTaskReorder(
    folderId: number,
    orderedIds: number[]
  ): Promise<void> {
    return transport.call("work_task_reorder", { folderId, orderedIds })
  }

  async function workTaskDelete(
    id: number,
    deleteWorktree = false
  ): Promise<void> {
    return transport.call("work_task_delete", { id, deleteWorktree })
  }

  async function workTaskStart(id: number): Promise<void> {
    return transport.call("work_task_start", { id })
  }

  /**
   * failed → queued. `note` (optional) reaches the retry prompt, and `blocks`
   * carries whatever the note box attached out of band (images, pasted bytes) —
   * stripped of uploaded payloads on the way out, exactly like a chat send.
   */
  async function workTaskRetry(
    id: number,
    note?: string | null,
    blocks?: PromptInputBlock[] | null,
    allowDuplicateSource?: boolean
  ): Promise<void> {
    return transport.call("work_task_retry", {
      id,
      note: note ?? null,
      blocks: stripUploadedTaskBlocks(blocks),
      allowDuplicateSource: allowDuplicateSource ?? false,
    })
  }

  /**
   * canceled → todo (back onto the board; started again explicitly). `note`
   * (optional) reaches the next run's prompt — a cancel usually had a reason.
   * `continueSession` makes that run resume the canceled session instead of
   * starting over in a new one.
   */
  async function workTaskRequeue(
    id: number,
    note?: string | null,
    blocks?: PromptInputBlock[] | null,
    allowDuplicateSource?: boolean,
    continueSession?: boolean
  ): Promise<void> {
    return transport.call("work_task_requeue", {
      id,
      note: note ?? null,
      blocks: stripUploadedTaskBlocks(blocks),
      allowDuplicateSource: allowDuplicateSource ?? false,
      continueSession: continueSession ?? false,
    })
  }

  /**
   * Plan when a to-do task starts (`scheduledAt` is an ISO instant; `null`
   * clears the plan). The engine claims it at that time exactly as if the start
   * button had been pressed — the folder's concurrency limit still applies.
   */
  async function workTaskSchedule(
    id: number,
    scheduledAt: string | null
  ): Promise<void> {
    return transport.call("work_task_schedule", { id, scheduledAt })
  }

  /**
   * Follow up on a reviewed task. `intent` picks the framing the agent receives
   * (see `lib/task-follow-up`); omitted means `revise`.
   */
  async function workTaskReturn(
    id: number,
    feedback: string,
    intent?: FollowUpIntent,
    blocks?: PromptInputBlock[] | null
  ): Promise<void> {
    return transport.call("work_task_return", {
      id,
      feedback,
      intent: intent ?? null,
      blocks: stripUploadedTaskBlocks(blocks),
    })
  }

  /**
   * Stop a task. `reason` (optional) is the user's own note about why — it lands
   * on the `canceled` entry of the progress timeline and is never replayed into
   * a later run's prompt (a requeue carries its own note for that).
   *
   * `deleteWorktree` takes the checkout along once the stop lands — best-effort,
   * so a removal that fails leaves a retryable `cleanup_state` on the card and
   * the task is canceled either way. It also deletes the work branch, which is
   * why the dialog leaves the box unchecked by default.
   */
  async function workTaskCancel(
    id: number,
    reason?: string | null,
    deleteWorktree = false,
    /** The run the asking dialog showed: one run again since is left running.
     *  Omitted: whatever runs now. */
    expectRunSeq?: number
  ): Promise<void> {
    return transport.call("work_task_cancel", {
      id,
      reason: reason ?? null,
      deleteWorktree,
      ...(expectRunSeq === undefined ? {} : { expectRunSeq }),
    })
  }

  /** Dispatch the agent-driven merge (`message: null` = the agent writes the
   *  commit message itself); the outcome rides `task://changed` events.
   *  Resolves `true` when the merge was QUEUED behind another landing of the same
   *  project instead of started — merges are serial per project, so a second
   *  acceptance takes a place in line rather than failing. */
  async function workTaskMerge(
    id: number,
    message: string | null,
    deleteWorktree: boolean,
    instructions: string | null = null,
    /** The run the asking dialog showed: a task run again since is refused.
     *  Omitted: the run in review now. */
    expectRunSeq?: number
  ): Promise<boolean> {
    return transport.call("work_task_merge", {
      id,
      message,
      deleteWorktree,
      instructions,
      ...(expectRunSeq === undefined ? {} : { expectRunSeq }),
    })
  }

  /** Accept a reviewed task by delivering it to a forge: an issue's task — or a
   *  task with no forge provenance, on its project's `origin` — publishes its
   *  branch and opens (or adopts) a pull request; a pull request's task pushes
   *  onto that pull request's own branch, and so does a task whose earlier
   *  delivery opened one it stayed in review after (`title`/`draft` are ignored
   *  there — nothing is created). Resolves with the pull request URL.
   *
   *  Unlike the merge dispatch this awaits the WHOLE operation — no agent runs,
   *  just a push and two REST calls — so a rejection is the real reason and the
   *  task is already back in review by the time it surfaces.
   *
   *  `markDone` finishes the task; `false` keeps it in review with the pull
   *  request recorded, for another round on the same branch.
   *
   *  `deleteWorktree` takes the checkout along once a delivery that finishes
   *  the task lands — the same offer the merge and complete acceptances make.
   *  It rides on the delivery: a removal that fails leaves a retryable cleanup
   *  mark on the card and this call still resolves with the URL. */
  async function workTaskDeliverPr(
    id: number,
    prTitle: string | null,
    draft: boolean,
    deleteWorktree: boolean,
    markDone: boolean,
    /** Which issues the pull request closes — a task made from several related
     *  issues only, and only before its first delivery fixed the list. Omitted
     *  (`undefined`) for every other delivery. */
    closes?: number[],
    /** Commit what the worktree holds uncommitted, with this message, before
     *  the push (see `workTaskUncommittedFiles`). Omitted, a dirty worktree is
     *  refused. */
    commitMessage?: string,
    /** The run the asking dialog showed: a task run again since is refused.
     *  Omitted: the run in review now. */
    expectRunSeq?: number,
    /** The description of a pull request this delivery opens, as the user
     *  approved it; codeg's closing references and provenance follow it.
     *  Omitted (or blank): only those, as every delivery always had. */
    prBody?: string
  ): Promise<string> {
    return transport.call("work_task_deliver_pr", {
      id,
      prTitle,
      draft,
      deleteWorktree,
      markDone,
      ...(closes === undefined ? {} : { closes }),
      ...(commitMessage === undefined ? {} : { commitMessage }),
      ...(expectRunSeq === undefined ? {} : { expectRunSeq }),
      ...(prBody === undefined ? {} : { prBody }),
    })
  }

  /** Stop waiting for the background work a running task's agent left going
   *  and settle the task now; whatever is still running is stopped with it. */
  async function workTaskStopBackgroundWait(id: number): Promise<void> {
    return transport.call("work_task_stop_background_wait", { id })
  }

  /** Withdraw a merge waiting in the project's queue; the task stays in review. */
  async function workTaskMergeUnqueue(id: number): Promise<void> {
    return transport.call("work_task_merge_unqueue", { id })
  }

  /** Finish a reviewed task that has nothing to merge (review → done), taking
   *  its worktree with it when asked. Refused if the worktree changed after all. */
  async function workTaskComplete(
    id: number,
    deleteWorktree: boolean
  ): Promise<void> {
    return transport.call("work_task_complete", { id, deleteWorktree })
  }

  async function workTaskArchive(id: number, archived: boolean): Promise<void> {
    return transport.call("work_task_archive", { id, archived })
  }

  /**
   * The answer about a forge-sourced task's thread comment, given while
   * accepting it: whether it is posted when the task finishes, and the reply it
   * carries per item number (blank or missing = the outcome line alone). Only
   * while the task is in review in generation `runSeq` — the one the dialog
   * showed; call it before the acceptance itself, which it then binds to that
   * generation (refused once the task ran again).
   */
  async function workTaskSetWriteback(
    id: number,
    runSeq: number,
    writeback: boolean,
    drafts: Record<number, string>
  ): Promise<void> {
    return transport.call("work_task_set_writeback", {
      id,
      runSeq,
      writeback,
      drafts,
    })
  }

  /** Remove the task's worktree + branch (also retries a failed cleanup). */
  async function workTaskCleanup(id: number): Promise<void> {
    return transport.call("work_task_cleanup", { id })
  }

  /** Unified diff of the worktree vs the task's recorded base. */
  async function workTaskDiff(
    id: number,
    file?: string | null
  ): Promise<string> {
    return transport.call("work_task_diff", { id, file: file ?? null })
  }

  async function workTaskChangedFiles(
    id: number
  ): Promise<WorkTaskChangedFile[]> {
    return transport.call("work_task_changed_files", { id })
  }

  /** What the task's worktree holds uncommitted — the files a delivery would
   *  commit before pushing. */
  async function workTaskUncommittedFiles(
    id: number
  ): Promise<WorkTaskUncommittedFile[]> {
    return transport.call("work_task_uncommitted_files", { id })
  }

  /** Effective settings after the folder → global → built-in fallback — what
   *  the engine will actually use for this folder. */
  async function workTaskSettingsEffective(
    folderId: number
  ): Promise<WorkTaskFolderSettings> {
    return transport.call("work_task_settings_effective", { folderId })
  }

  async function workTaskSettingsGet(
    folderId: number
  ): Promise<WorkTaskFolderSettings> {
    return transport.call("work_task_settings_get", { folderId })
  }

  /** The folder's own settings row, or null when it follows the global
   *  defaults — how the settings dialog tells the two apart. */
  async function workTaskSettingsGetOwn(
    folderId: number
  ): Promise<WorkTaskFolderSettings | null> {
    return transport.call("work_task_settings_get_own", { folderId })
  }

  async function workTaskSettingsSet(
    folderId: number,
    settings: WorkTaskFolderSettings
  ): Promise<void> {
    return transport.call("work_task_settings_set", { folderId, settings })
  }

  /** Drop the folder's own settings row — it reverts to the global defaults. */
  async function workTaskSettingsDelete(folderId: number): Promise<void> {
    return transport.call("work_task_settings_delete", { folderId })
  }

  async function workTaskTemplateList(): Promise<WorkTaskTemplate[]> {
    return transport.call("work_task_template_list", {})
  }

  /** Upsert by exact name: an existing template of the same name is replaced. */
  async function workTaskTemplateSave(draft: {
    name: string
    title: string
    config: WorkTaskConfig
  }): Promise<WorkTaskTemplate> {
    return transport.call("work_task_template_save", {
      draft: { ...draft, config: stripUploadedTaskConfig(draft.config) },
    })
  }

  async function workTaskTemplateDelete(id: number): Promise<void> {
    return transport.call("work_task_template_delete", { id })
  }

  // Directory browser (for web/server mode)

  async function getHomeDirectory(): Promise<string> {
    return transport.call("get_home_directory")
  }

  async function listDirectoryEntries(path: string): Promise<DirectoryEntry[]> {
    return transport.call("list_directory_entries", { path })
  }

  /** Create one new directory on this client's filesystem host. */
  async function createDirectory(
    parentPath: string,
    name: string
  ): Promise<string> {
    return transport.call("create_directory", { parentPath, name })
  }

  async function listDirectoryWithFiles(
    path: string
  ): Promise<DirectoryItem[]> {
    return transport.call("list_directory_with_files", { path })
  }

  // `btoa` only accepts a binary string, and `String.fromCharCode(...bytes)`
  // hits the call-stack limit somewhere around a few hundred KB. Chunk the
  // buffer so a 2 MB upload encodes without blowing the stack.
  function arrayBufferToBase64(buf: ArrayBuffer): string {
    const bytes = new Uint8Array(buf)
    let binary = ""
    const chunkSize = 0x8000
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const slice = bytes.subarray(i, i + chunkSize) as unknown as number[]
      binary += String.fromCharCode.apply(null, slice)
    }
    return btoa(binary)
  }

  // Upload a single attachment to the server.
  //
  // Web mode: streams the file via multipart/form-data to the same origin the
  // page was served from. Desktop + remote workspace: routes through the Rust
  // `remote_upload_attachment` command, because the webview's `fetch` can't
  // hit a plain `http://` remote (mixed-content rules block secure-context
  // requests). Returns the server-side absolute path so the caller can attach
  // it as a `file://` ResourceLink — identical shape on both transports.
  /** Subscribe to remote-desktop attachment upload progress (desktop only). */
  async function listenAttachmentUploadProgress(
    handler: (progress: AttachmentUploadProgress) => void
  ): Promise<() => void> {
    if (!isDesktop()) return () => {}
    const { listen } = await import("@tauri-apps/api/event")
    return listen<AttachmentUploadProgress>(
      "attachment://upload-progress",
      (event) => handler(event.payload)
    )
  }

  /**
   * Watch the desktop proxy's progress channel for exactly this upload.
   *
   * Returns a no-op unsubscribe for the web transport (XHR reports inline) and
   * for uploads that carry no id. Failures to subscribe are swallowed: progress
   * is a nicety, and losing it must never fail the upload itself.
   */
  async function watchAttachmentUpload(
    reporter: AttachmentUploadReporter | null | undefined
  ): Promise<() => void> {
    const id = reporter?.id
    const onProgress = reporter?.onProgress
    if (!id || !onProgress || !isDesktop()) return () => {}
    try {
      return await listenAttachmentUploadProgress((progress) => {
        if (progress.uploadId === id)
          onProgress(progress.loaded, progress.total)
      })
    } catch {
      return () => {}
    }
  }

  // An upload handed to the relay Shell (see `shellUpload`), its answer read the
  // way the direct upload reads its own: a 401 raises the same dialog, another
  // failure throws the backend's error body, success parses as JSON.
  async function relayUploadJson<T>(request: ShellUploadRequest): Promise<T> {
    const res = await shellUpload(request)
    if (res.status === 401) {
      onUnauthorized?.(unauthorizedSource(res.headers.get("www-authenticate")))
      throw new Error("Unauthorized")
    }
    if (res.status < 200 || res.status >= 300) {
      let err: unknown
      try {
        err = JSON.parse(res.body) as unknown
      } catch {
        err = { code: "network_error", message: `HTTP ${res.status}` }
      }
      throw err
    }
    return JSON.parse(res.body) as T
  }

  async function uploadAttachment(
    file: File,
    sessionId?: string | null,
    progress?: AttachmentUploadReporter
  ): Promise<UploadAttachmentResult> {
    if (file.size === 0) {
      // Skip empty files at the entry — both the web and remote-desktop
      // transports would otherwise dutifully POST a zero-byte multipart part
      // (the server records it under `~/.codeg/uploads/<bucket>/...`), and
      // we'd attach a ResourceLink to an empty file. Throw the sentinel and
      // let the pool's catch block log + continue.
      throw new EmptyAttachmentError(file.name)
    }
    const remoteId = remoteConnectionId
    if (isDesktop() && remoteId !== null) {
      const buf = await file.arrayBuffer()
      // `shellTransport()` resolves to the local Tauri transport even when
      // a `RemoteDesktopTransport` is configured — we deliberately want the
      // local IPC here, not the proxy, because `remote_upload_attachment`
      // lives on this desktop binary.
      const stop = await watchAttachmentUpload(progress)
      try {
        return await shellTransport()
          .call<UploadAttachmentResult>("remote_upload_attachment", {
            connectionId: remoteId,
            ...(configRevision ? { configRevision } : {}),
            uploadId: progress?.id ?? null,
            fileName: file.name,
            mimeType: file.type || null,
            sessionId: sessionId ?? null,
            dataBase64: arrayBufferToBase64(buf),
          })
          .catch(handleRemoteShellError)
      } finally {
        stop()
      }
    }
    // Local desktop: there is no server, so `save_pasted_attachment` keeps the
    // bytes in this machine's own uploads directory.
    if (isDesktop()) {
      const buf = await file.arrayBuffer()
      return shellTransport().call<UploadAttachmentResult>(
        "save_pasted_attachment",
        {
          fileName: file.name,
          mimeType: file.type || null,
          sessionId: sessionId ?? null,
          dataBase64: arrayBufferToBase64(buf),
        }
      )
    }

    if (isRelayEmbedded()) {
      // Inside the relay Shell: the Shell streams the file through its tunnel.
      // The backend takes `session_id` before or after the file.
      return relayUploadJson<UploadAttachmentResult>({
        path: "/api/upload_attachment",
        fields: sessionId ? [["session_id", sessionId]] : [],
        files: [{ field: "file", file }],
        onProgress: progress?.onProgress,
      })
    }

    // XHR rather than fetch so the composer gets byte-level progress.
    return new Promise<UploadAttachmentResult>((resolve, reject) => {
      const token = authToken
      const xhr = new XMLHttpRequest()
      xhr.open("POST", `${baseUrl}/api/upload_attachment`)
      for (const [name, value] of Object.entries(codegAuthHeaders(token))) {
        xhr.setRequestHeader(name, value)
      }

      if (progress?.onProgress) {
        const onProgress = progress.onProgress
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) onProgress(event.loaded, event.total)
        }
      }

      xhr.onload = () => {
        if (xhr.status === 401) {
          onUnauthorized?.(
            unauthorizedSource(xhr.getResponseHeader("www-authenticate"))
          )
          reject(new Error("Unauthorized"))
          return
        }
        if (xhr.status < 200 || xhr.status >= 300) {
          let err: unknown
          try {
            err = JSON.parse(xhr.responseText) as unknown
          } catch {
            err = { code: "network_error", message: `HTTP ${xhr.status}` }
          }
          reject(err)
          return
        }
        try {
          resolve(JSON.parse(xhr.responseText) as UploadAttachmentResult)
        } catch (e) {
          reject(e instanceof Error ? e : new Error(String(e)))
        }
      }
      xhr.onerror = () => reject(new Error("Network error during upload"))

      const form = new FormData()
      form.append("file", file, file.name)
      if (sessionId) form.append("session_id", sessionId)
      xhr.send(form)
    })
  }

  // Upload a file picked from the desktop machine's filesystem to the remote
  // codeg-server bound to the current window. The Tauri-native drag-drop event
  // hands us OS paths (not `File` objects), so we read the bytes via Rust,
  // then reuse the same `remote_upload_attachment` channel. Only callable from
  // a window that has a remote workspace attached; non-remote callers should
  // continue to use `appendResourceAttachments` with the local path directly.
  async function uploadLocalPathToRemote(
    path: string,
    sessionId?: string | null,
    progress?: AttachmentUploadReporter
  ): Promise<UploadAttachmentResult> {
    const remoteId = remoteConnectionId
    if (remoteId === null) {
      throw new Error(
        "uploadLocalPathToRemote requires an active remote workspace"
      )
    }
    const shell = shellTransport()
    const file = await shell.call<{
      fileName: string
      mimeType: string | null
      size: number
      dataBase64: string
    }>("read_local_file_for_upload", { path })
    if (file.size === 0) {
      // Mirror the `uploadAttachment` empty-file guard. The Rust side
      // already read the bytes, so we've paid the cost — drop on the
      // floor here rather than send a zero-byte multipart upstream.
      throw new EmptyAttachmentError(file.fileName)
    }
    const stop = await watchAttachmentUpload(progress)
    try {
      return await shell
        .call<UploadAttachmentResult>("remote_upload_attachment", {
          connectionId: remoteId,
          ...(configRevision ? { configRevision } : {}),
          uploadId: progress?.id ?? null,
          fileName: file.fileName,
          mimeType: file.mimeType,
          sessionId: sessionId ?? null,
          dataBase64: file.dataBase64,
        })
        .catch(handleRemoteShellError)
    } finally {
      stop()
    }
  }

  /**
   * Returns true when the current window can drive these helpers. Both
   * pure-web mode and remote-desktop mode qualify; only a local-desktop
   * Tauri window (no remote binding) is rejected, because it has its own
   * native file dialogs and these helpers would just be the wrong tool.
   */
  function isWorkspaceFileApiAvailable(): boolean {
    return !isDesktop() || remoteConnectionId !== null
  }

  function assertWorkspaceFileApiAvailable(action: string): void {
    if (!isWorkspaceFileApiAvailable()) {
      throw new Error(
        `${action} is not available in local desktop mode; use the OS file dialogs instead.`
      )
    }
  }

  async function workspaceFileFetch(
    endpoint: string,
    body: BodyInit,
    isMultipart: boolean
  ): Promise<Response> {
    const token = authToken
    const headers = codegAuthHeaders(token)
    if (!isMultipart) {
      headers["Content-Type"] = "application/json"
    }
    const res = await fetch(`${baseUrl}/api/${endpoint}`, {
      method: "POST",
      headers,
      body,
    })
    if (res.status === 401) {
      onUnauthorized?.(unauthorizedSource(res.headers.get("www-authenticate")))
      throw new Error("Unauthorized")
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({
        code: "network_error",
        message: `HTTP ${res.status}`,
      }))
      throw err
    }
    return res
  }

  /**
   * Upload one workspace file. Two transports:
   *
   *   - **Web** — `XMLHttpRequest` direct to `/api/upload_workspace_file`,
   *     so we get byte-level upload progress and `AbortSignal` honoring.
   *   - **Remote desktop** — uses `uploadWorkspaceLocalPathsToRemote` with
   *     native file paths. Browser `File` objects are intentionally rejected
   *     there because Tauri IPC is not a streaming binary transport.
   *
   * Empty files are allowed: a workspace legitimately contains zero-byte
   * placeholders (`.gitkeep`, `__init__.py`). The chat-attachment uploader
   * still rejects them because feeding nothing to an LLM is meaningless,
   * but here we forward whatever the user picked.
   */
  async function uploadWorkspaceFile(
    args: UploadWorkspaceFileArgs
  ): Promise<UploadWorkspaceFileResult> {
    assertWorkspaceFileApiAvailable("uploadWorkspaceFile")

    if (isDesktop() && remoteConnectionId !== null) {
      throw new Error(
        "uploadWorkspaceFile requires browser File input; use uploadWorkspaceLocalPathsToRemote in remote desktop mode"
      )
    }

    if (isRelayEmbedded()) {
      // Inside the relay Shell: the Shell streams the file through its tunnel,
      // text fields first as the backend needs them.
      const fields: [string, string][] = [
        ["root_path", args.rootPath],
        ["target_path", args.targetPath],
      ]
      if (args.relativePath) fields.push(["relative_path", args.relativePath])
      return relayUploadJson<UploadWorkspaceFileResult>({
        path: "/api/upload_workspace_file",
        fields,
        files: [{ field: "file", file: args.file }],
        onProgress: args.onProgress,
        signal: args.signal,
      })
    }

    return new Promise<UploadWorkspaceFileResult>((resolve, reject) => {
      const token = authToken
      const xhr = new XMLHttpRequest()
      xhr.open("POST", `${baseUrl}/api/upload_workspace_file`)
      for (const [name, value] of Object.entries(codegAuthHeaders(token))) {
        xhr.setRequestHeader(name, value)
      }

      if (args.onProgress) {
        const onProgress = args.onProgress
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            onProgress(event.loaded, event.total)
          }
        }
      }

      xhr.onload = () => {
        if (xhr.status === 401) {
          onUnauthorized?.(
            unauthorizedSource(xhr.getResponseHeader("www-authenticate"))
          )
          reject(new Error("Unauthorized"))
          return
        }
        if (xhr.status < 200 || xhr.status >= 300) {
          let err: unknown
          try {
            err = JSON.parse(xhr.responseText) as unknown
          } catch {
            err = {
              code: "network_error",
              message: `HTTP ${xhr.status}`,
            }
          }
          reject(err)
          return
        }
        try {
          resolve(JSON.parse(xhr.responseText) as UploadWorkspaceFileResult)
        } catch (e) {
          reject(e instanceof Error ? e : new Error(String(e)))
        }
      }
      xhr.onerror = () => reject(new Error("Network error during upload"))
      xhr.onabort = () =>
        reject(new DOMException("Upload aborted", "AbortError"))

      // Wire the AbortSignal. The listener is removed on `loadend` so a
      // long-lived controller shared across many sequential uploads
      // doesn't leak listeners (the parent XHR will have been GC'd
      // anyway, but the listener kept a strong reference until then).
      if (args.signal) {
        if (args.signal.aborted) {
          xhr.abort()
          return
        }
        const signal = args.signal
        const onAbort = () => xhr.abort()
        signal.addEventListener("abort", onAbort, { once: true })
        xhr.addEventListener("loadend", () => {
          signal.removeEventListener("abort", onAbort)
        })
      }

      // Order matters: the backend reads text fields before the `file`
      // stream so it can resolve the destination before any bytes land.
      const form = new FormData()
      form.append("root_path", args.rootPath)
      form.append("target_path", args.targetPath)
      if (args.relativePath) {
        form.append("relative_path", args.relativePath)
      }
      form.append("file", args.file, args.file.name)
      xhr.send(form)
    })
  }

  async function uploadWorkspaceLocalPathsToRemote(args: {
    rootPath: string
    targetPath: string
    entries: RemoteWorkspaceUploadPathEntry[]
  }): Promise<RemoteWorkspaceUploadPathsResult> {
    const connectionId = remoteConnectionId
    if (connectionId === null) {
      throw new Error(
        "uploadWorkspaceLocalPathsToRemote: no active remote connection"
      )
    }
    try {
      return await shellTransport().call<RemoteWorkspaceUploadPathsResult>(
        "remote_upload_workspace_paths",
        {
          connectionId,
          ...(configRevision ? { configRevision } : {}),
          windowInstanceId,
          rootPath: args.rootPath,
          targetPath: args.targetPath,
          entries: args.entries,
        }
      )
    } catch (err) {
      if (isRemoteAuthenticationFailed(err)) {
        onUnauthorized?.()
      }
      throw err
    }
  }

  async function listenWorkspaceTransferProgress(
    handler: (event: WorkspaceTransferProgress) => void
  ): Promise<() => void> {
    if (!isDesktop()) return () => {}
    return shellTransport().subscribe<WorkspaceTransferProgress>(
      "workspace://transfer-progress",
      (event) => {
        if (
          event.connectionId !== undefined &&
          event.connectionId !== remoteConnectionId
        )
          return
        if (
          windowInstanceId &&
          event.windowInstanceId &&
          event.windowInstanceId !== windowInstanceId
        )
          return
        handler(event)
      }
    )
  }

  async function cancelWorkspaceTransfer(transferId: string): Promise<boolean> {
    return shellTransport().call<boolean>("remote_cancel_workspace_transfer", {
      transferId,
      connectionId: remoteConnectionId,
      windowInstanceId,
    })
  }

  function isRemoteAuthenticationFailed(err: unknown): boolean {
    return (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: unknown }).code === "authentication_failed"
    )
  }

  function openBrowserDownloadUrl(url: string, filename: string): void {
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = filename
    anchor.rel = "noopener"
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
  }

  async function createWorkspaceDownloadTicket(args: {
    rootPath: string
    path: string
    kind: WorkspaceDownloadKind
  }): Promise<WorkspaceDownloadTicket> {
    const res = await workspaceFileFetch(
      "workspace_download_ticket",
      JSON.stringify(args),
      false
    )
    return res.json()
  }

  async function downloadWorkspaceFile(
    rootPath: string,
    path: string,
    fileName: string
  ): Promise<WorkspaceDownloadResult> {
    assertWorkspaceFileApiAvailable("downloadWorkspaceFile")

    if (isDesktop() && remoteConnectionId !== null) {
      return downloadWorkspaceViaRemoteProxy({
        endpoint: "remote_download_workspace_file",
        rootPath,
        path,
        suggestedName: fileName,
      })
    }

    const ticket = await createWorkspaceDownloadTicket({
      rootPath,
      path,
      kind: "file",
    })
    openBrowserDownloadUrl(ticket.url, ticket.filename || fileName)
    return { status: "started" }
  }

  async function downloadWorkspaceDir(
    rootPath: string,
    path: string,
    dirName: string
  ): Promise<WorkspaceDownloadResult> {
    assertWorkspaceFileApiAvailable("downloadWorkspaceDir")

    if (isDesktop() && remoteConnectionId !== null) {
      return downloadWorkspaceViaRemoteProxy({
        endpoint: "remote_download_workspace_dir",
        rootPath,
        path,
        suggestedName: `${dirName}.zip`,
      })
    }

    const ticket = await createWorkspaceDownloadTicket({
      rootPath,
      path,
      kind: "dir",
    })
    openBrowserDownloadUrl(ticket.url, ticket.filename || `${dirName}.zip`)
    return { status: "started" }
  }

  async function downloadWorkspaceViaRemoteProxy(opts: {
    endpoint: "remote_download_workspace_file" | "remote_download_workspace_dir"
    rootPath: string
    path: string
    suggestedName: string
  }): Promise<WorkspaceDownloadResult> {
    const connectionId = remoteConnectionId
    if (connectionId === null) {
      throw new Error(
        "downloadWorkspaceFile (remote): no active remote connection"
      )
    }
    const { save } = await import("@tauri-apps/plugin-dialog")
    const savePath = await save({ defaultPath: opts.suggestedName })
    if (!savePath) {
      return { status: WORKSPACE_DOWNLOAD_CANCELLED }
    }
    try {
      const result = await trackWorkspaceDownload({
        savePath,
        host: binding.name,
        listen: listenWorkspaceTransferProgress,
        cancel: cancelWorkspaceTransfer,
        run: (requestId) =>
          shellTransport().call(opts.endpoint, {
            requestId,
            connectionId,
            ...(configRevision ? { configRevision } : {}),
            windowInstanceId,
            rootPath: opts.rootPath,
            path: opts.path,
            savePath,
          }),
      })
      if (result.cancelled) return { status: WORKSPACE_DOWNLOAD_CANCELLED }
      return {
        status: "done",
        savedPath: savePath,
        bytes: result.bytes,
        transferId: result.transferId,
      }
    } catch (err) {
      handleRemoteShellError(err)
    }
  }

  // File tree and git log commands

  async function getFileTree(
    path: string,
    maxDepth?: number
  ): Promise<FileTreeNode[]> {
    return transport.call("get_file_tree", {
      path,
      maxDepth: maxDepth ?? null,
    })
  }

  /**
   * Flat, gitignore-aware listing of every file/dir under `path`. Ignored
   * directories are pruned during the backend walk (no depth cap), so deeply
   * nested files are reachable while the payload stays small. Used by file search.
   */
  async function listWorkspaceFiles(
    path: string
  ): Promise<WorkspaceFileEntry[]> {
    return transport.call("list_workspace_files", { path })
  }

  /** Compatibility no-op. Discovery starts only with a cancellable query. */
  async function prepareWorkspaceFileSearch(path: string): Promise<void> {
    return transport.call("prepare_workspace_file_search", { path })
  }

  // Older remote hosts still expose the full listing. Reuse one listing for
  // nearby keystrokes and retry native search after it expires.
  let legacyFileSearch: {
    path: string
    startedAt: number
    files: Promise<
      { entry: WorkspaceFileEntry; lowerName: string; lowerPath: string }[]
    >
  } | null = null

  /** Rank across the workspace and transfer only a bounded set of matches. */
  async function searchWorkspaceFiles(
    path: string,
    query: string,
    options: {
      limit?: number
      filesOnly?: boolean
      refresh?: boolean
      /** Reject a cached snapshot built more than this many ms ago. */
      maxAgeMs?: number
      request?: { consumerId: string; generation: number }
      signal?: AbortSignal
    } = {}
  ): Promise<WorkspaceFileEntry[]> {
    const {
      signal,
      request = { consumerId: randomUUID(), generation: 0 },
      ...params
    } = options
    if (signal?.aborted) return []
    const searchLegacy = async () => {
      if (signal?.aborted) return []
      let listing = legacyFileSearch
      if (
        listing?.path !== path ||
        params.refresh ||
        performance.now() - listing.startedAt > (params.maxAgeMs ?? Infinity)
      ) {
        const pending = {
          path,
          startedAt: performance.now(),
          files: listWorkspaceFiles(path).then((entries) =>
            entries.map((entry) => ({
              entry,
              lowerName: entry.name.toLowerCase(),
              lowerPath: entry.path.toLowerCase(),
            }))
          ),
        }
        legacyFileSearch = listing = pending
        const expire = () => {
          if (legacyFileSearch === pending) legacyFileSearch = null
        }
        void pending.files.then(() => setTimeout(expire, 5000), expire)
      }
      const files = await listing.files
      if (signal?.aborted) return []
      return rankFileMatches(
        query,
        params.filesOnly
          ? files.filter(({ entry }) => entry.kind === "file")
          : files,
        Math.min(200, Math.max(1, params.limit ?? 100))
      ).map(({ entry }) => entry)
    }
    if (legacyFileSearch?.path === path) return searchLegacy()
    const cancel = () => {
      void transport
        .call("cancel_workspace_file_search", { request })
        .catch(() => {})
    }
    signal?.addEventListener("abort", cancel, { once: true })
    try {
      return await transport.call(
        "search_workspace_files",
        {
          path,
          query,
          ...params,
          request,
        },
        {
          // The backend bounds queue wait + traversal to five minutes. Give both
          // HTTP transports time to receive that result, including a cold build.
          timeoutMs: 330_000,
        }
      )
    } catch (error) {
      if (
        remoteConnectionId !== null &&
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "not_implemented"
      ) {
        return searchLegacy()
      }
      throw error
    } finally {
      signal?.removeEventListener("abort", cancel)
    }
  }

  async function startWorkspaceStateStream(
    rootPath: string,
    wantsTreeGit = true
  ): Promise<WorkspaceSnapshotResponse> {
    return transport.call("start_workspace_state_stream", {
      rootPath,
      wantsTreeGit,
    })
  }

  async function stopWorkspaceStateStream(
    rootPath: string,
    wantsTreeGit = true
  ): Promise<void> {
    return transport.call("stop_workspace_state_stream", {
      rootPath,
      wantsTreeGit,
    })
  }

  async function getWorkspaceSnapshot(
    rootPath: string,
    sinceSeq?: number
  ): Promise<WorkspaceSnapshotResponse> {
    return transport.call("get_workspace_snapshot", {
      rootPath,
      sinceSeq: sinceSeq ?? null,
    })
  }

  async function readFileBase64(
    path: string,
    maxBytes?: number
  ): Promise<string> {
    return transport.call("read_file_base64", {
      path,
      maxBytes: maxBytes ?? null,
    })
  }

  // Workspace-confined base64 read: `path` is relative to `rootPath` and is
  // canonicalized server-side (resolving symlinks), so it can never read outside
  // the workspace. Used by the HTML preview to inline local sub-resources safely.
  async function readWorkspaceFileBase64(
    rootPath: string,
    path: string,
    maxBytes?: number
  ): Promise<string> {
    return transport.call("read_workspace_file_base64", {
      rootPath,
      path,
      maxBytes: maxBytes ?? null,
    })
  }

  async function readFilePreview(
    rootPath: string,
    path: string
  ): Promise<FilePreviewContent> {
    return transport.call("read_file_preview", { rootPath, path })
  }

  async function readFileForEdit(
    rootPath: string,
    path: string
  ): Promise<FileEditContent> {
    return transport.call("read_file_for_edit", { rootPath, path })
  }

  async function saveFileContent(
    rootPath: string,
    path: string,
    content: string,
    expectedEtag?: string | null
  ): Promise<FileSaveResult> {
    return transport.call("save_file_content", {
      rootPath,
      path,
      content,
      expectedEtag: expectedEtag ?? null,
    })
  }

  async function saveFileCopy(
    rootPath: string,
    path: string,
    content: string
  ): Promise<FileSaveResult> {
    return transport.call("save_file_copy", {
      rootPath,
      path,
      content,
    })
  }

  async function renameFileTreeEntry(
    rootPath: string,
    path: string,
    newName: string
  ): Promise<string> {
    return transport.call("rename_file_tree_entry", {
      rootPath,
      path,
      newName,
    })
  }

  /**
   * Move a file/directory into a different directory of the same workspace,
   * keeping its name. `sourcePath` and `destDir` are workspace-relative
   * (forward slashes); `destDir` is `""` for the workspace root. Resolves to the
   * moved entry's new workspace-relative path.
   */
  async function moveFileTreeEntry(
    rootPath: string,
    sourcePath: string,
    destDir: string
  ): Promise<string> {
    return transport.call("move_file_tree_entry", {
      rootPath,
      sourcePath,
      destDir,
    })
  }

  async function deleteFileTreeEntry(
    rootPath: string,
    path: string
  ): Promise<void> {
    return transport.call("delete_file_tree_entry", { rootPath, path })
  }

  async function createFileTreeEntry(
    rootPath: string,
    path: string,
    name: string,
    kind: "file" | "dir"
  ): Promise<string> {
    return transport.call("create_file_tree_entry", {
      rootPath,
      path,
      name,
      kind,
    })
  }

  async function gitLog(
    path: string,
    limit?: number,
    branch?: string,
    remote?: string,
    skip?: number,
    author?: string,
    allBranches?: boolean,
    withFiles?: boolean
  ): Promise<GitLogResult> {
    return transport.call("git_log", {
      path,
      limit: limit ?? null,
      branch: branch ?? null,
      remote: remote ?? null,
      skip: skip ?? null,
      author: author ?? null,
      allBranches: allBranches ?? null,
      withFiles: withFiles ?? null,
    })
  }

  async function gitCurrentUser(path: string): Promise<string | null> {
    return transport.call("git_current_user", { path })
  }

  async function gitCommitFiles(
    path: string,
    commit: string
  ): Promise<GitLogFileChange[]> {
    return transport.call("git_commit_files", { path, commit })
  }

  // On-demand author search for the log filter — real repo authors matching
  // `query` (case-insensitive, most-active first). Debounced client-side; no
  // upfront full-repo scan.
  async function gitSearchAuthors(
    path: string,
    query: string,
    limit?: number
  ): Promise<string[]> {
    return transport.call("git_search_authors", {
      path,
      query,
      limit: limit ?? null,
    })
  }

  async function gitCommitBranches(
    path: string,
    commit: string
  ): Promise<string[]> {
    return transport.call("git_commit_branches", { path, commit })
  }

  async function gitReset(
    path: string,
    commit: string,
    mode: GitResetMode
  ): Promise<void> {
    return transport.call("git_reset", { path, commit, mode })
  }

  // Terminal commands

  async function terminalSpawn(
    workingDir: string,
    shell?: string,
    initialCommand?: string,
    terminalId?: string
  ): Promise<string> {
    return transport.call("terminal_spawn", {
      workingDir,
      shell: shell ?? null,
      initialCommand: initialCommand ?? null,
      terminalId: terminalId ?? null,
    })
  }

  async function terminalWrite(
    terminalId: string,
    data: string
  ): Promise<void> {
    return transport.call("terminal_write", { terminalId, data })
  }

  async function terminalResize(
    terminalId: string,
    cols: number,
    rows: number
  ): Promise<void> {
    return transport.call("terminal_resize", { terminalId, cols, rows })
  }

  /**
   * Recent output of an already-running terminal, for a viewer attaching to a
   * PTY it did not spawn (a canvas terminal card or restored panel tab).
   * `alive: false, exists: true` carries retained final output; `exists: false`
   * means no session is known. Older backends omit `exists`.
   *
   * Subscribe to `terminal://output/<id>` BEFORE calling this, and drop the
   * events whose `seq` is at or below the returned `seq` — that overlap is
   * already in `data`. See `TerminalEvent.seq`.
   */
  async function terminalSnapshot(
    terminalId: string
  ): Promise<TerminalSnapshot> {
    return transport.call("terminal_snapshot", { terminalId })
  }

  async function terminalKill(terminalId: string): Promise<void> {
    return transport.call("terminal_kill", { terminalId })
  }

  /** End the process while retaining its final output until terminalKill.
   * Older servers without keepOutput close and forget the terminal instead. */
  async function terminalStop(terminalId: string): Promise<void> {
    return transport.call("terminal_kill", { terminalId, keepOutput: true })
  }

  async function terminalList(): Promise<TerminalInfo[]> {
    return transport.call("terminal_list")
  }

  async function startWebServer(params?: {
    port?: number
    host?: string
    token?: string | null
  }): Promise<WebServerInfo> {
    return transport.call("start_web_server", {
      port: params?.port ?? null,
      host: params?.host ?? null,
      token: params?.token ?? null,
    })
  }

  async function stopWebServer(): Promise<void> {
    return transport.call("stop_web_server")
  }

  async function getWebServerStatus(): Promise<WebServerInfo | null> {
    return transport.call("get_web_server_status")
  }

  async function getWebServiceConfig(): Promise<WebServiceConfig> {
    return transport.call("get_web_service_config")
  }

  async function updateWebServiceConfig(
    config: WebServiceConfigUpdate
  ): Promise<WebServiceConfig> {
    return transport.call("update_web_service_config", { config })
  }

  async function probeWebServicePort(
    port?: number
  ): Promise<WebServicePortProbe> {
    return transport.call("probe_web_service_port", {
      port: port ?? null,
    })
  }

  // ─── Chat Channels ───

  async function listChatChannels(): Promise<ChatChannelInfo[]> {
    return transport.call("list_chat_channels")
  }

  async function createChatChannel(params: {
    name: string
    channelType: string
    configJson: string
    enabled: boolean
    dailyReportEnabled: boolean
    dailyReportTime?: string | null
  }): Promise<ChatChannelInfo> {
    return transport.call("create_chat_channel", {
      name: params.name,
      channelType: params.channelType,
      configJson: params.configJson,
      enabled: params.enabled,
      dailyReportEnabled: params.dailyReportEnabled,
      dailyReportTime: params.dailyReportTime ?? null,
    })
  }

  async function updateChatChannel(params: {
    id: number
    name?: string | null
    enabled?: boolean | null
    configJson?: string | null
    eventFilterJson?: string | null
    dailyReportEnabled?: boolean | null
    dailyReportTime?: string | null
  }): Promise<ChatChannelInfo> {
    return transport.call("update_chat_channel", {
      id: params.id,
      name: params.name ?? null,
      enabled: params.enabled ?? null,
      configJson: params.configJson ?? null,
      eventFilterJson: params.eventFilterJson ?? null,
      dailyReportEnabled: params.dailyReportEnabled ?? null,
      dailyReportTime: params.dailyReportTime ?? null,
    })
  }

  async function deleteChatChannel(id: number): Promise<void> {
    return transport.call("delete_chat_channel", { id })
  }

  async function saveChatChannelToken(
    channelId: number,
    token: string
  ): Promise<void> {
    return transport.call("save_chat_channel_token", { channelId, token })
  }

  async function getChatChannelHasToken(channelId: number): Promise<boolean> {
    return transport.call("get_chat_channel_has_token", { channelId })
  }

  async function deleteChatChannelToken(channelId: number): Promise<void> {
    return transport.call("delete_chat_channel_token", { channelId })
  }

  async function connectChatChannel(id: number): Promise<void> {
    return transport.call("connect_chat_channel", { id })
  }

  async function disconnectChatChannel(id: number): Promise<void> {
    return transport.call("disconnect_chat_channel", { id })
  }

  async function testChatChannel(id: number): Promise<void> {
    return transport.call("test_chat_channel", { id })
  }

  async function getChatChannelStatus(): Promise<ChannelStatusInfo[]> {
    return transport.call("get_chat_channel_status")
  }

  async function listChatChannelMessages(params: {
    channelId: number
    limit?: number
    offset?: number
  }): Promise<ChatChannelMessageLog[]> {
    return transport.call("list_chat_channel_messages", {
      channelId: params.channelId,
      limit: params.limit ?? null,
      offset: params.offset ?? null,
    })
  }

  async function getChatCommandPrefix(): Promise<string> {
    return transport.call("get_chat_command_prefix")
  }

  async function setChatCommandPrefix(prefix: string): Promise<void> {
    return transport.call("set_chat_command_prefix", { prefix })
  }

  async function getChatEventFilter(): Promise<string[] | null> {
    return transport.call("get_chat_event_filter")
  }

  async function setChatEventFilter(filter: string[] | null): Promise<void> {
    return transport.call("set_chat_event_filter", { filter })
  }

  async function getChatEventWebhooks(): Promise<WebhookConfig[]> {
    return transport.call("get_chat_event_webhooks")
  }

  async function setChatEventWebhooks(
    webhooks: WebhookConfig[]
  ): Promise<void> {
    return transport.call("set_chat_event_webhooks", { webhooks })
  }

  async function getChatEventTopLevelOnly(): Promise<boolean> {
    return transport.call("get_chat_event_top_level_only")
  }

  async function setChatEventTopLevelOnly(enabled: boolean): Promise<void> {
    return transport.call("set_chat_event_top_level_only", { enabled })
  }

  async function getChatMessageLanguage(): Promise<string> {
    return transport.call("get_chat_message_language")
  }

  async function setChatMessageLanguage(language: string): Promise<void> {
    return transport.call("set_chat_message_language", { language })
  }

  // ─── WeChat QR Code Auth ───

  async function weixinGetQrcode(): Promise<{
    qrcode_id: string
    qrcode_img_content: string
  }> {
    return transport.call("weixin_get_qrcode")
  }

  async function weixinCheckQrcode(
    channelId: number,
    qrcode: string
  ): Promise<{
    status: string
  }> {
    return transport.call("weixin_check_qrcode", { channelId, qrcode })
  }

  // ---------------------------------------------------------------------------
  // Model Providers
  // ---------------------------------------------------------------------------

  async function listModelProviders(): Promise<ModelProviderInfo[]> {
    return transport.call("list_model_providers")
  }

  async function createModelProvider(
    input: ModelProviderInput
  ): Promise<ModelProviderInfo> {
    return transport.call("create_model_provider", {
      input: {
        name: input.name,
        apiKey: input.apiKey,
        endpoints: input.endpoints,
        models: input.models ?? [],
        presetId: input.presetId ?? null,
      },
    })
  }

  /** An edit; an omitted field is left as it is. `presetId: ""` clears it. */
  async function updateModelProvider(input: {
    id: number
    name?: string
    apiKey?: string
    endpoints?: ProviderEndpoint[]
    models?: ProviderModelEntry[]
    presetId?: string
  }): Promise<UpdateModelProviderResult> {
    return transport.call("update_model_provider", { input })
  }

  async function deleteModelProvider(id: number): Promise<void> {
    return transport.call("delete_model_provider", { id })
  }

  /** Keep the /model picker ids codeg adds for an unbound Claude agent; returns
   *  how many running sessions now need a restart. */
  async function acpUpdateClaudeModelPicker(models: string[]): Promise<number> {
    return transport.call("acp_update_claude_model_picker", { models })
  }

  /** The models a provider lists, asked the way the agent itself would ask.
   *  Fails with a `providerModels.<code>` i18n key. */
  async function listProviderModels(
    params: ProviderModelsRequest
  ): Promise<ProviderModelList> {
    return transport.call("list_provider_models", { params })
  }

  // ─── SpaceRing account (this Codeg's own) ───────────────────────────────
  // The account of the Codeg this window talks to — the desktop app's, or a
  // codeg-server's — which SpaceRing's hosted relay uses. Not Codeg Web's
  // per-browser sign-in (`lib/srn-account/web-source.ts`). The same commands
  // answer as Tauri commands and as `POST /api/<name>`; a relay refuses them.

  /** The account as it is (`loading` until the token store has been read). */
  async function getSrnInstanceAccount(): Promise<SrnAccountState> {
    return transport.call("srn_account")
  }

  /** Checks the account with SpaceRing; `user` is the person's "check
   *  again", which is not throttled. */
  async function checkSrnInstanceOnline(
    trigger: SrnCheckTrigger = "user"
  ): Promise<SrnAccountState> {
    return transport.call("srn_check_online", { trigger })
  }

  /** Who is signed in, and where this page may manage the account
   *  (`manage`) — the one account route a relay lets through. No
   *  authorization page, no scopes, no problem: the phone UI's account card
   *  reads it. */
  async function srnAccountSummary(): Promise<SrnAccountSummary> {
    return transport.call("srn_account_summary")
  }

  /** Ends the sign-in waiting for the browser, if any. `options`: a typed
   *  access token confirming it (a device token is refused). */
  async function cancelSrnInstanceSignIn(
    options?: CallOptions
  ): Promise<SrnAccountState> {
    return transport.call("srn_cancel_sign_in", undefined, options)
  }

  /** Signs out. `expectedSrn`: the account shown — nothing happens if another
   *  one is signed in by then. `options`: a typed access token confirming it
   *  (a device token is refused). */
  async function signOutSrnInstance(
    expectedSrn?: number,
    options?: CallOptions
  ): Promise<SrnSignOutResult> {
    return transport.call(
      "srn_sign_out",
      {
        expectedSrn,
        locale: getCurrentEffectiveAppLocale(),
      },
      options
    )
  }

  /** Desktop: starts a sign-in in the system browser (loopback return). */
  async function signInSrnInstanceOnDesktop(): Promise<SrnAccountState> {
    return transport.call("srn_sign_in", {
      locale: getCurrentEffectiveAppLocale(),
    })
  }

  /** Desktop: opens the waiting sign-in's page in the system browser again. */
  async function reopenSrnInstanceSignIn(): Promise<SrnAccountState> {
    return transport.call("srn_reopen_sign_in")
  }

  /** codeg-server: starts a sign-in that returns to `<origin>/srn-callback/`.
   *  `origin` is this page's `window.location.origin`. */
  async function beginSrnInstanceLogin(
    origin: string,
    options?: CallOptions
  ): Promise<SrnInstanceLogin> {
    return transport.call(
      "srn_instance_begin_login",
      { origin, locale: getCurrentEffectiveAppLocale() },
      options
    )
  }

  /** codeg-server: hands over the code and state SpaceRing sent the browser
   *  back with (`/srn-callback/`'s fragment). */
  async function completeSrnInstanceLogin(
    code: string,
    state: string,
    options?: CallOptions
  ): Promise<SrnAccountState> {
    return transport.call("srn_instance_complete", { code, state }, options)
  }

  async function getDelegationSettings(): Promise<DelegationSettings> {
    return transport.call("get_delegation_settings")
  }

  async function setDelegationSettings(
    settings: DelegationSettings
  ): Promise<DelegationSettings> {
    return transport.call("set_delegation_settings", { settings })
  }

  async function getCodegMcpServiceStatus(): Promise<CodegMcpServiceStatus> {
    return transport.call("get_codeg_mcp_service_status")
  }

  /** Bind the broker socket if it isn't already answering. Idempotent. */
  async function startCodegMcpService(): Promise<void> {
    return transport.call("start_codeg_mcp_service")
  }

  /** Flip one tool group by the slug the status report uses. The backend
   * dispatches to that feature's own settings writer, so this is the same write
   * the settings window performs — sibling fields and change events included. */
  async function setCodegMcpToolGroup(
    key: string,
    enabled: boolean
  ): Promise<void> {
    return transport.call("set_codeg_mcp_tool_group", { key, enabled })
  }

  async function generativeUiSkillInfo(): Promise<GenerativeUiSkillInfo> {
    return transport.call("generative_ui_skill_info")
  }

  async function generativeUiListAllInstallStatuses(): Promise<
    ExpertInstallStatus[]
  > {
    return transport.call("generative_ui_list_all_install_statuses")
  }

  async function generativeUiApplyLinks(
    ops: LinkOp[]
  ): Promise<LinkOpResult[]> {
    return transport.call("generative_ui_apply_links", { ops })
  }

  async function generativeUiReadContent(skillId?: string): Promise<string> {
    return transport.call(
      "generative_ui_read_content",
      skillId === undefined ? undefined : { skillId }
    )
  }

  async function getFeedbackSettings(): Promise<FeedbackSettings> {
    return transport.call("get_feedback_settings")
  }

  async function setFeedbackSettings(
    settings: FeedbackSettings
  ): Promise<FeedbackSettings> {
    return transport.call("set_feedback_settings", { settings })
  }

  /**
   * Submit a live-feedback note to a running connection (the `check_user_feedback`
   * steering path). Returns the stored note (it also arrives via the
   * `feedback_submitted` event). Rejects when no turn is in flight — callers
   * detect that with `isNoActiveTurnRejection` and fall back to a normal prompt.
   *
   * `blocks` (optional) is the full prompt-block draft when the note carries
   * image attachments; `text` stays the recorded/display form. Blocks ride the
   * native `_session/steering` wire only — the backend rejects them on the pull
   * path (same `NoActiveTurn` fallback) so an attachment is never silently
   * dropped. Uploaded payloads are stripped to their `file://` markers in every
   * HTTP-body mode, exactly like `acpPrompt`; the backend re-hydrates them.
   */
  async function submitSessionFeedback(
    connectionId: string,
    text: string,
    blocks?: PromptInputBlock[] | null
  ): Promise<FeedbackItem> {
    return feedbackItemOrThrow(
      await submitSessionFeedbackOutcome(connectionId, text, blocks)
    )
  }

  async function getQuestionSettings(): Promise<QuestionSettings> {
    return transport.call("get_question_settings")
  }

  async function setQuestionSettings(
    settings: QuestionSettings
  ): Promise<QuestionSettings> {
    return transport.call("set_question_settings", { settings })
  }

  async function getSessionInfoSettings(): Promise<SessionInfoSettings> {
    return transport.call("get_session_info_settings")
  }

  async function setSessionInfoSettings(
    settings: SessionInfoSettings
  ): Promise<SessionInfoSettings> {
    return transport.call("set_session_info_settings", { settings })
  }

  async function getBrowserToolsSettings(): Promise<BrowserToolsSettings> {
    return transport.call("get_browser_tools_settings")
  }

  async function setBrowserToolsSettings(
    settings: BrowserToolsSettings
  ): Promise<BrowserToolsSettings> {
    return transport.call("set_browser_tools_settings", { settings })
  }

  async function getChatAuthoringSettings(): Promise<ChatAuthoringSettings> {
    return transport.call("get_chat_authoring_settings")
  }

  async function setChatAuthoringSettings(
    settings: ChatAuthoringSettings
  ): Promise<ChatAuthoringSettings> {
    return transport.call("set_chat_authoring_settings", { settings })
  }

  /** Live probe — opens a transient ACP connection to `agent_type`, reads what
   * it advertises (modes / config_options), and tears down. Used by the
   * delegation-settings UI so the option set on screen matches exactly what
   * codeg-mcp will receive when a subagent is spawned for delegation.
   *
   * Does NOT touch chat-side `selectorsCache` or `localStorage` preferences. */
  async function describeAgentOptions(
    agentType: AgentType,
    workingDir?: string | null,
    /** Config selections to apply on the probe session before reading the
     *  snapshot. Callers pass the model: an agent that derives one option's
     *  choices from another's value (opencode lists `effort` per model) then
     *  answers for the user's selection instead of its own default model. An
     *  applied option still reports the agent's own pick as its `current_value`
     *  (what it runs when left unset), so a "Default" label keeps naming the
     *  agent's model rather than the selection. */
    configValues?: Record<string, string> | null
  ): Promise<AgentOptionsSnapshot> {
    // The backend probe has its own 60s timeout (`ConnectionManager::
    // probe_agent_options`) plus 500ms grace + poll/serialization
    // overhead. The default transport timeout of 60s would race with
    // that and surface "Request timed out" before the backend can
    // return `ProbeTimedOut`. 70s gives the backend a clean margin to
    // produce its structured error.
    return transport.call(
      "acp_describe_agent_options",
      {
        agentType,
        workingDir: workingDir ?? null,
        configValues: configValues ?? null,
      },
      { timeoutMs: 70_000 }
    )
  }

  /**
   * Subscribe to backup/restore progress. Works in both runtimes: the backend
   * emits through the unified event bridge (Tauri webview + WS broadcaster).
   */
  async function listenBackupProgress(
    handler: (event: BackupProgress) => void
  ): Promise<() => void> {
    return transport.subscribe<BackupProgress>("backup://progress", handler)
  }

  async function cancelBackup(opId: string): Promise<boolean> {
    return transport.call<boolean>("backup_cancel", { opId })
  }

  /** Desktop export: native save dialog → write the archive to the chosen path. */
  async function exportBackupDesktop(
    opts: BackupExportOptions
  ): Promise<BackupManifest | null> {
    const { save } = await import("@tauri-apps/plugin-dialog")
    const encrypted = !!opts.passphrase
    const ext = encrypted ? "codegbak" : "codeg.zip"
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")
    const destPath = await save({
      defaultPath: `codeg-backup-${stamp}.${ext}`,
      filters: [{ name: "Codeg backup", extensions: [ext] }],
    })
    if (!destPath) return null
    return transport.call<BackupManifest>("backup_create", {
      options: {
        includeExternalTranscripts: opts.includeExternalTranscripts,
        passphrase: opts.passphrase ?? null,
      },
      destPath,
    })
  }

  /** Web export: build server-side, then trigger a browser download via ticket. */
  async function exportBackupWeb(
    opts: BackupExportOptions
  ): Promise<BackupTicketResult> {
    const ticket = await transport.call<BackupTicketResult>(
      "backup_create_ticket",
      {
        includeExternalTranscripts: opts.includeExternalTranscripts,
        passphrase: opts.passphrase ?? null,
      },
      { timeoutMs: BACKUP_LONG_CALL_TIMEOUT_MS }
    )
    const a = document.createElement("a")
    a.href = `${baseUrl}${ticket.url}`
    a.download = ticket.filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    return ticket
  }

  /** Web restore step 1: upload the archive once; returns an opaque upload id. */
  async function uploadBackupWeb(
    file: File,
    onProgress?: (loaded: number, total: number) => void
  ): Promise<string> {
    if (isRelayEmbedded()) {
      // Inside the relay Shell: the Shell streams the archive through its
      // tunnel (an archive over its per-file limit is refused up front).
      const res = await relayUploadJson<{ uploadId: string }>({
        path: "/api/backup_upload",
        files: [{ field: "file", file }],
        onProgress,
      })
      return res.uploadId
    }
    return new Promise<string>((resolve, reject) => {
      const token = authToken
      const xhr = new XMLHttpRequest()
      xhr.open("POST", `${baseUrl}/api/backup_upload`)
      for (const [name, value] of Object.entries(codegAuthHeaders(token))) {
        xhr.setRequestHeader(name, value)
      }
      if (onProgress) {
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) onProgress(event.loaded, event.total)
        }
      }
      xhr.onload = () => {
        if (xhr.status === 401) {
          onUnauthorized?.(
            unauthorizedSource(xhr.getResponseHeader("www-authenticate"))
          )
          reject(new Error("Unauthorized"))
          return
        }
        if (xhr.status < 200 || xhr.status >= 300) {
          let err: unknown
          try {
            err = JSON.parse(xhr.responseText) as unknown
          } catch {
            err = { code: "network_error", message: `HTTP ${xhr.status}` }
          }
          reject(err)
          return
        }
        try {
          const res = JSON.parse(xhr.responseText) as { uploadId: string }
          resolve(res.uploadId)
        } catch (e) {
          reject(e instanceof Error ? e : new Error(String(e)))
        }
      }
      xhr.onerror = () => reject(new Error("Network error during upload"))
      const form = new FormData()
      form.append("file", file, file.name)
      xhr.send(form)
    })
  }

  /** Restore step 1 (desktop: by path) — decrypt once, preview, get a handle. */
  async function prepareBackupSourceDesktop(
    srcPath: string,
    passphrase?: string | null
  ): Promise<PreparedBackupSource> {
    return transport.call<PreparedBackupSource>(
      "backup_prepare_source",
      { srcPath, passphrase: passphrase ?? null },
      { timeoutMs: BACKUP_LONG_CALL_TIMEOUT_MS }
    )
  }

  /** Restore step 1 (web: by upload id). */
  async function prepareBackupSourceWeb(
    uploadId: string,
    passphrase?: string | null
  ): Promise<PreparedBackupSource> {
    return transport.call<PreparedBackupSource>(
      "backup_prepare_source",
      { uploadId, passphrase: passphrase ?? null },
      { timeoutMs: BACKUP_LONG_CALL_TIMEOUT_MS }
    )
  }

  /**
   * Drop a prepared source. Safe to call on an already-released handle, and safe
   * to skip — an abandoned source is reaped on idle and at startup — but calling
   * it removes the decrypted archive immediately.
   */
  async function releaseBackupSource(sourceId: string): Promise<boolean> {
    return transport.call<boolean>("backup_release_source", { sourceId })
  }

  /** Stage a restore (desktop). Applied on next app start. */
  async function stageRestoreDesktop(args: {
    sourceId: string
    externalMode?: ExternalRestoreMode | null
  }): Promise<StagedRestore> {
    return transport.call<StagedRestore>(
      "backup_restore_stage",
      {
        sourceId: args.sourceId,
        externalMode: args.externalMode ?? null,
      },
      { timeoutMs: BACKUP_LONG_CALL_TIMEOUT_MS }
    )
  }

  /** Stage a restore (web). Applied on next server start. */
  async function stageRestoreWeb(args: {
    sourceId: string
    externalMode?: ExternalRestoreMode | null
  }): Promise<StageRestoreWebResult> {
    return transport.call<StageRestoreWebResult>(
      "backup_restore_stage",
      {
        sourceId: args.sourceId,
        externalMode: args.externalMode ?? null,
      },
      { timeoutMs: BACKUP_LONG_CALL_TIMEOUT_MS }
    )
  }

  /** Scan a backup for external transcripts whose live target already exists. */
  async function scanExternalConflicts(
    sourceId: string
  ): Promise<ExternalConflict[]> {
    return transport.call<ExternalConflict[]>(
      "backup_scan_external_conflicts",
      { sourceId },
      { timeoutMs: BACKUP_LONG_CALL_TIMEOUT_MS }
    )
  }

  /**
   * Agents connected right now. Advisory only — the actual guarantee is a lock
   * the backend takes before it writes, which downgrades to the side location
   * rather than failing.
   */
  async function backupActiveAgents(): Promise<string[]> {
    return transport.call<string[]>("backup_active_agents", {})
  }

  /** Pre-restore safety snapshots still on disk, newest first. */
  async function listSafetySnapshots(): Promise<SafetySnapshot[]> {
    return transport.call<SafetySnapshot[]>("backup_list_safety_snapshots", {})
  }

  /** Stage a rollback to a safety snapshot; applied on the next start. */
  async function rollbackToSnapshot(snapshotId: string): Promise<unknown> {
    return transport.call("backup_rollback", { snapshotId })
  }

  /**
   * Discard a staged restore that was never applied. The escape hatch when the
   * restart after staging never happened and every retry hits `alreadyPending`.
   */
  async function discardPendingRestore(): Promise<boolean> {
    return transport.call<boolean>("backup_discard_pending", {})
  }

  // ── Forge workbench (Issues/PR) ────────────────────────────────────────────

  /** The folder's `origin` remote parsed into forge coordinates, if any. */
  async function folderForgeRemote(
    folderId: number
  ): Promise<ForgeRemote | null> {
    return transport.call("folder_forge_remote", { folderId })
  }

  async function forgeListIssues(
    folderId: number,
    query: ForgeListQuery
  ): Promise<ForgeIssueList> {
    return transport.call("forge_list_issues", {
      folderId,
      query: {
        tab: query.tab,
        state: query.state ?? "open",
        assignedMe: query.assignedMe ?? false,
        labels: query.labels ?? [],
        search: query.search ?? null,
        sort: query.sort ?? "newest",
        page: query.page ?? 1,
        perPage: query.perPage ?? DEFAULT_FORGE_PAGE_SIZE,
        accountId: query.accountId ?? null,
      },
    })
  }

  /** One issue, read in full — its description included.
   *
   *  CNB's issue LIST omits the body (its pull list carries one), so the detail
   *  panel asks for the item itself the moment it opens — one request, paid only
   *  for the item somebody is reading, the same trade the comment thread makes.
   *  No other forge takes this path: their list rows already carry the body. */
  async function forgeIssueDetail(
    folderId: number,
    number: number,
    accountId?: string | null
  ): Promise<ForgeIssueRow> {
    return transport.call("forge_issue_detail", {
      folderId,
      number,
      accountId: accountId ?? null,
    })
  }

  /** One tab's count — a badge on the workbench's switcher — or null when the
   *  forge declines to count, the probe fails, or GitHub calls the search
   *  incomplete.
   *
   *  Ask only for the tab you are NOT showing. The visible tab's count already
   *  came back inside its own list response, and re-asking would make every
   *  filter change cost three search calls against a quota of thirty a MINUTE. */
  async function forgeTabCount(
    folderId: number,
    tab: ForgeTab,
    filters: ForgeCountFilters = {}
  ): Promise<number | null> {
    return transport.call("forge_tab_count", {
      folderId,
      tab,
      filters: {
        state: filters.state ?? "open",
        assignedMe: filters.assignedMe ?? false,
        labels: filters.labels ?? [],
        search: filters.search ?? null,
        accountId: filters.accountId ?? null,
      },
    })
  }

  /** The repository's labels, for the workbench's label filter. Its own call
   *  (and its own cache in the page): labels change far more slowly than the
   *  list, and on GitHub this runs on the core quota rather than search's
   *  30-per-minute one. */
  /** Download to the backend cache; render its binary resource URL. */
  async function forgeReadImage(
    folderId: number,
    uploadPath: string,
    accountId?: string | null
  ): Promise<ForgeImage> {
    const image = await transport.call<ForgeImage>("forge_read_image", {
      folderId,
      uploadPath,
      accountId: accountId ?? null,
    })
    if (remoteConnectionId !== null) {
      // Preserve the remote connection's custom auth headers and support HTTP
      // remote servers: Rust copies the binary into this desktop's cache.
      try {
        return await shellTransport().call<ForgeImage>(
          "remote_cache_forge_image",
          { connectionId: remoteConnectionId, url: image.url, configRevision }
        )
      } catch (error) {
        return handleRemoteShellError(error)
      }
    }
    return isDesktop() ? image : { ...image, url: `${baseUrl}${image.url}` }
  }

  async function forgeListLabels(
    folderId: number,
    accountId?: string | null
  ): Promise<ForgeLabelList> {
    return transport.call("forge_list_labels", {
      folderId,
      accountId: accountId ?? null,
    })
  }

  /** One page of a work item's comments, oldest first.
   *
   *  Its own call rather than part of the list: a thread is one request per ITEM,
   *  and a list page holds thirty of them whose reader opens at most one. On
   *  GitHub it runs on the core quota (5000/hour) rather than search's
   *  30-per-minute one, so opening panel after panel cannot starve the list. */
  async function forgeListComments(
    folderId: number,
    query: ForgeCommentQuery
  ): Promise<ForgeCommentList> {
    return transport.call("forge_list_comments", {
      folderId,
      filters: {
        kind: query.kind,
        number: query.number,
        page: query.page ?? 1,
        perPage: query.perPage ?? DEFAULT_FORGE_COMMENT_PAGE_SIZE,
        accountId: query.accountId ?? null,
      },
    })
  }

  /**
   * Post one comment, and get back the comment as the FORGE stored it.
   *
   * The result is what the thread appends — not the text that was sent. They
   * differ in every field that matters: the id (the React key, and the handle
   * that de-duplicates it when the next page arrives), the author as the forge
   * resolved it from the token, the timestamp and the permalink.
   *
   * Never retried: a retried POST posts twice, and a thread other people read is
   * the wrong place to be approximately once.
   */
  async function forgeCreateComment(
    folderId: number,
    draft: {
      kind: "issue" | "pr"
      number: number
      body: string
      accountId?: string | null
    }
  ): Promise<ForgeComment> {
    return transport.call("forge_create_comment", {
      folderId,
      draft: {
        kind: draft.kind,
        number: draft.number,
        body: draft.body,
        accountId: draft.accountId ?? null,
      },
    })
  }

  /**
   * Close or reopen one item, and get back the row the forge now serves.
   *
   * The returned row is the point: flipping `state` locally would be a guess.
   * The item may have been closed in the browser a moment ago, a lock may have
   * refused the write, and on GitHub a pull request merged in between comes back
   * `merged` rather than `closed`.
   */
  async function forgeSetItemState(
    folderId: number,
    request: {
      kind: "issue" | "pr"
      number: number
      action: ForgeStateAction
      accountId?: string | null
    }
  ): Promise<ForgeIssueRow> {
    return transport.call("forge_set_item_state", {
      folderId,
      request: {
        kind: request.kind,
        number: request.number,
        action: request.action,
        accountId: request.accountId ?? null,
      },
    })
  }

  /** Open a new issue on the folder's repository. As everywhere else on this
   *  surface, the repository is derived from the folder's own remote — there is
   *  no field here to point this account's token at somewhere else. */
  async function forgeCreateIssue(
    folderId: number,
    draft: {
      title: string
      body?: string | null
      labels?: string[]
      accountId?: string | null
    }
  ): Promise<ForgeIssueRow> {
    return transport.call("forge_create_issue", {
      folderId,
      draft: {
        title: draft.title,
        body: draft.body ?? null,
        labels: draft.labels ?? [],
        accountId: draft.accountId ?? null,
      },
    })
  }

  /** One proposed change's branches, size, mergeability and CI. Asked only when
   *  the panel opens on a PULL REQUEST — a list page holds thirty rows whose
   *  reader opens at most one, so folding this into every row would spend its
   *  requests on rows nobody looks at. */
  async function forgeChangeDetail(
    folderId: number,
    number: number,
    accountId?: string | null
  ): Promise<ForgeChangeDetail> {
    return transport.call("forge_change_detail", {
      folderId,
      query: { number, accountId: accountId ?? null },
    })
  }

  /** CI summaries for one page of proposed changes — the list rows' marks.
   *  Asked AFTER the list has drawn, and never an error the page shows: a forge
   *  that cannot answer comes back `available: false`, which draws nothing. */
  async function forgeCheckSummaries(
    folderId: number,
    numbers: number[],
    accountId?: string | null
  ): Promise<ForgeCheckSummaryList> {
    return transport.call("forge_check_summaries", {
      folderId,
      query: { numbers, accountId: accountId ?? null },
    })
  }

  /** Approve the workflow runs held on a pull request (GitHub). `headSha` is the
   *  commit the person reviewed: the backend refuses if the change has moved on
   *  since, rather than approving a push nobody looked at. */
  async function forgeApproveWorkflows(
    folderId: number,
    number: number,
    headSha: string,
    accountId?: string | null
  ): Promise<ForgeApproveResult> {
    return transport.call("forge_approve_workflows", {
      folderId,
      request: { number, headSha, accountId: accountId ?? null },
    })
  }

  /** One page of the files a proposed change touches. Paths and counters only —
   *  reading the diff itself is what the task worktree and the app's diff view
   *  are for. */
  async function forgeChangeFiles(
    folderId: number,
    query: {
      number: number
      page?: number
      perPage?: number
      accountId?: string | null
    }
  ): Promise<ForgeChangedFileList> {
    return transport.call("forge_change_files", {
      folderId,
      query: {
        number: query.number,
        page: query.page ?? 1,
        perPage: query.perPage ?? DEFAULT_FORGE_FILES_PAGE_SIZE,
        accountId: query.accountId ?? null,
      },
    })
  }

  /** Who a comment on this folder's repository would be posted as.
   *
   *  The panel cannot work this out: which stored account serves a folder is
   *  decided in the backend, from the origin remote's HOST and an optional
   *  pinned account, so reading "the default account" out of the settings list
   *  would name the wrong person on every folder that is not on it.
   *
   *  Local — it reads stored settings and sends nothing to the forge. */
  async function forgeIdentity(
    folderId: number,
    accountId?: string | null
  ): Promise<ForgeIdentity> {
    return transport.call("forge_identity", {
      folderId,
      accountId: accountId ?? null,
    })
  }

  /** Which merge methods the folder's repository permits.
   *
   *  A REPOSITORY fact, not a change's — which is why it is not a field on
   *  `forgeChangeDetail`: folding it in would spend a request on every change
   *  opened merely to read it. Asked once, when the panel is about to draw the
   *  merge button. */
  async function forgeMergeOptions(
    folderId: number,
    accountId?: string | null
  ): Promise<ForgeMergeOptions> {
    return transport.call("forge_merge_options", {
      folderId,
      accountId: accountId ?? null,
    })
  }

  /** Land one proposed change, and get back the row the forge now serves.
   *
   *  The returned row is the point, as it is for `forgeSetItemState`: GitHub has
   *  no merged STATE (a merged pull request reports `closed`, and only
   *  `merged_at` tells them apart), so a local guess would paint a change that
   *  just landed as one somebody abandoned.
   *
   *  `null` means IT MERGED AND THE ROW COULD NOT BE READ BACK — GitHub's merge
   *  response does not contain the pull request, so the row costs a second
   *  request that can fail on its own. It is emphatically not a failure: the
   *  change is on the base branch, and reporting one would invite somebody to run
   *  an irreversible operation twice.
   *
   *  `headSha` is the commit the caller was looking at. Both forges refuse with a
   *  409 when the branch has moved since, which is the point of sending it: the
   *  panel decided with a diff, a file list and a set of checks that all describe
   *  ONE commit. */
  async function forgeMergeChange(
    folderId: number,
    request: {
      number: number
      method: ForgeMergeMethod
      headSha?: string | null
      accountId?: string | null
    }
  ): Promise<ForgeIssueRow | null> {
    return transport.call("forge_merge_change", {
      folderId,
      request: {
        number: request.number,
        method: request.method,
        headSha: request.headSha ?? null,
        accountId: request.accountId ?? null,
      },
    })
  }

  /** Trigger a work task from an issue. Duplicate / folder-mismatch come back
   *  as discriminated outcomes for the dialog to act on, not as errors. */
  async function workTaskCreateFromForge(
    draft: ForgeTaskDraftInput
  ): Promise<ForgeCreateResult> {
    return transport.call("work_task_create_from_forge", { draft })
  }

  /** One task for several related issues — see `ForgeIssuesTaskDraftInput`. */
  async function workTaskCreateFromForgeIssues(
    draft: ForgeIssuesTaskDraftInput
  ): Promise<ForgeIssuesCreateResult> {
    return transport.call("work_task_create_from_forge_issues", { draft })
  }

  /** Latest task per source key (any state) — drives the row chips. */
  async function workTaskLookupBySource(
    sourceKeys: string[]
  ): Promise<ForgeTaskLink[]> {
    return transport.call("work_task_lookup_by_source", { sourceKeys })
  }

  /** The repository panel's preferences, every scope at once. Read once per page
   *  mount (and again after the settings dialog saves) rather than per trigger:
   *  the trigger dialog opens from a row click and must not wait on a round trip
   *  to draw. */
  async function forgeSettingsGet(): Promise<ForgeSettingsStore> {
    return transport.call("forge_settings_get", {})
  }

  /**
   * Save ONE scope and get back every scope as stored — trimmed, with blank
   * instructions dropped.
   *
   * `folderId = null` writes the global row. `settings = null` drops a folder's
   * own row so it follows the global one again, which is how "use global
   * defaults" saves (the global row itself cannot be dropped — there is nothing
   * behind it).
   */
  async function forgeSettingsSet(
    folderId: number | null,
    settings: ForgePanelSettings | null
  ): Promise<ForgeSettingsStore> {
    return transport.call("forge_settings_set", { folderId, settings })
  }
  /**
   * Upgrade an agent codeg launches but does not install (Kiro CLI) through the
   * vendor's own updater, streaming its output on the install topic. Resolves to
   * the version found afterwards — the same one when nothing newer existed.
   */
  async function acpUpdateSystemAgent(
    agentType: AgentType,
    taskId: string
  ): Promise<string | null> {
    // The updater downloads a whole build (Kiro's are 150–360 MB), and the
    // backend gives it up to 15 minutes (`SYSTEM_UPDATE_TIMEOUT`). Outlast that,
    // so a slow update ends with the backend's own answer instead of the default
    // 60 s web-call timeout — which would report a failure and free the Upgrade
    // button while the updater is still running.
    return transport.call(
      "acp_update_system_agent",
      { agentType, taskId },
      { timeoutMs: 16 * 60_000 }
    )
  }

  /** Every assistant, tombstones included, in display order. */
  async function assistantList(): Promise<AssistantInfo[]> {
    return transport.call("assistant_list", {})
  }

  // ─── Personal agent ────────────────────────────────────────────────────────
  // Reads work in every process; actions go to the process running the agent
  // and fail elsewhere with `errors.engineElsewhere`.

  async function personalAgentGet(
    bot?: number | null
  ): Promise<PersonalAgentSnapshot> {
    return transport.call("personal_agent_get", { botId: bot ?? null })
  }

  async function personalAgentSave(
    draft: PersonalAgentDraft,
    bot?: number | null
  ): Promise<PersonalAgentInfo> {
    return transport.call("personal_agent_save", {
      draft,
      botId: bot ?? null,
    })
  }

  /** A page older than `beforeId` (the newest without), never cutting a turn
   *  — or, with `sinceId`, every row from `sinceId` up to `beforeId` (none and
   *  `too_far` when that is more than one read returns). */
  async function personalAgentTimeline(
    beforeId?: number | null,
    limit?: number,
    sinceId?: number | null,
    bot?: number | null
  ): Promise<TimelinePage> {
    return transport.call("personal_agent_timeline", {
      beforeId: beforeId ?? null,
      limit: limit ?? null,
      sinceId: sinceId ?? null,
      botId: bot ?? null,
    })
  }

  /** Rows by id (at most 100). */
  async function personalAgentTimelineRows(
    ids: number[],
    bot?: number | null
  ): Promise<TimelineRow[]> {
    return transport.call("personal_agent_timeline_rows", {
      ids,
      botId: bot ?? null,
    })
  }

  /** Rows changed since `since` (inclusive), or past `after`, from `minId` up. */
  async function personalAgentTimelineUpdatedSince(
    since: string | null,
    after: TimelineCursor | null,
    minId: number | null,
    bot?: number | null
  ): Promise<TimelineChanges> {
    return transport.call("personal_agent_timeline_updated_since", {
      since,
      after,
      minId,
      botId: bot ?? null,
    })
  }

  async function personalAgentSend(
    text: string,
    blocks?: unknown[] | null,
    replyTo?: number | null,
    bot?: number | null,
    /** The button of the quoted reply's card it came from (9.2). */
    card?: CardClick | null,
    /** The assistant's question it answers (`ItemInfo.id`). */
    answersItem?: number | null
  ): Promise<TimelineRow> {
    return transport.call("personal_agent_send", {
      text,
      blocks: blocks && blocks.length > 0 ? blocks : null,
      replyTo: replyTo ?? null,
      botId: bot ?? null,
      card: card ?? null,
      answersItem: answersItem ?? null,
    })
  }

  /** Record what a button of a card in an assistant's reply did (9.2): the
   *  reply row, as it now is. */
  async function personalAgentCardAct(
    bot: number | null | undefined,
    rowId: number,
    element: string,
    act: { action: "pa.item"; label?: string | null; op?: string | null }
  ): Promise<TimelineRow> {
    return transport.call("personal_agent_card_act", {
      botId: bot ?? null,
      rowId,
      element,
      action: act.action,
      label: act.label ?? null,
      op: act.op ?? null,
    })
  }

  async function personalAgentCancel(bot?: number | null): Promise<void> {
    return transport.call("personal_agent_cancel", { botId: bot ?? null })
  }

  /** [Retry] on a failed row of the activity: the work again, or — no
   *  assistant handed it out — the board's failed task; as the row read it
   *  (`expectUpdatedAt`), refused when it changed since. */
  async function personalAgentWorkRetry(
    bot: number | null,
    target: { dispatchId: number } | { taskId: number },
    expectUpdatedAt: string,
    /** Work that is a board task's: the task's version as the row read it. */
    expectTaskUpdatedAt?: string | null
  ): Promise<{ dispatch_id?: number; task_id?: number; retry_of?: number }> {
    return transport.call("personal_agent_work_retry", {
      botId: bot ?? null,
      dispatchId: "dispatchId" in target ? target.dispatchId : null,
      taskId: "taskId" in target ? target.taskId : null,
      expectUpdatedAt,
      expectTaskUpdatedAt: expectTaskUpdatedAt ?? null,
    })
  }

  /** [Hand to {name}] on a failed row: the work's assistant asked to look
   *  into it, as the row read it. */
  async function personalAgentDispatchHand(
    bot: number | null,
    dispatchId: number,
    expectUpdatedAt: string
  ): Promise<void> {
    return transport.call("personal_agent_dispatch_hand", {
      botId: bot ?? null,
      dispatchId,
      expectUpdatedAt,
    })
  }

  /** [Merge PR] on the activity: the watched pull request merged at the head
   *  the row read. */
  async function personalAgentPrMerge(
    bot: number | null,
    watchId: number,
    headSha: string
  ): Promise<PrMergeOutcome> {
    return transport.call("personal_agent_pr_merge", {
      botId: bot ?? null,
      watchId,
      headSha,
    })
  }

  /** [Ask again] on the activity: the message matter `itemId` waits on, its
   *  receiver's turn over without an answer, asked again. Whether this press
   *  asked (`false`: asked a moment ago). */
  async function personalAgentMessageNudge(
    bot: number | null,
    itemId: number
  ): Promise<boolean> {
    return transport.call("personal_agent_message_nudge", {
      botId: bot ?? null,
      itemId,
    })
  }

  /** Stop the assistant's turn of batch `batchId` only — the one a row of the
   *  activity read: one over already, or another begun since, is left.
   *  Whether it was stopped. */
  async function personalAgentCancelTurn(
    bot: number | null,
    batchId: number
  ): Promise<boolean> {
    return transport.call("personal_agent_cancel_turn", {
      botId: bot ?? null,
      batchId,
    })
  }

  /** "Stop everything": all the assistant has going — its turn, the work it
   *  dispatched, the messages nobody started on. */
  async function personalAgentStopAll(bot?: number | null): Promise<void> {
    return transport.call("personal_agent_stop_all", { botId: bot ?? null })
  }

  /** Change settings item by item: the account's preferences and team, or
   *  assistant `bot`'s own. Returns what changed. */
  async function personalAgentSettingsPatch(
    changes: PersonalAgentSettingChange[],
    bot?: number | null
  ): Promise<PersonalAgentApplied[]> {
    return transport.call("personal_agent_settings_patch", {
      changes,
      botId: bot ?? null,
    })
  }

  /** The owner's assistants, primary first. */
  /** The roster: every assistant with how the owner arranged it and its
   *  live state (8.3). */
  async function personalAgentBots(): Promise<RosterEntry[]> {
    return transport.call("personal_agent_bots", {})
  }

  /** The documents an assistant wrote in its working directory, newest
   *  first. */
  async function personalAgentOutputs(
    botId?: number | null
  ): Promise<PersonalAgentOutputDoc[]> {
    return transport.call("personal_agent_outputs", { botId })
  }

  /** One of those documents, as text. */
  async function personalAgentOutputRead(
    botId: number | null | undefined,
    path: string
  ): Promise<string> {
    return transport.call("personal_agent_output_read", { botId, path })
  }

  /** Arrange an assistant on the roster (4.14). */
  async function personalAgentRosterAct(
    botId: number,
    act: RosterAct
  ): Promise<void> {
    return transport.call("personal_agent_roster_act", { botId, act })
  }

  /** The steps the brain's turn in flight went through. */
  async function personalAgentTurnSteps(
    botId?: number | null
  ): Promise<StepLine[]> {
    return transport.call("personal_agent_turn_steps", { botId })
  }

  /** Settle one of an assistant's open matters: done, dropped, later (it
   *  waits on time, no due), or snoozed until `until` — `15m`, `1h`,
   *  `tomorrow` (tomorrow morning) or an ISO 8601 time with its offset. A
   *  snooze without `until` is `later`. */
  async function personalAgentItemAct(
    botId: number | null | undefined,
    itemId: number,
    act: "done" | "skip" | "drop" | "later" | "snooze",
    until?: "15m" | "1h" | "tomorrow" | (string & {}),
    /** Where the owner did it: the activity panel (taken back with the
     *  result's `undo`) or a card the assistant drew. */
    from: "panel" | "card" = "panel",
    /** The matter's `updated_at` as the button read it: refused
     *  (`matterErrors.changed`) when it was written since. */
    expectUpdatedAt: string | null = null
  ): Promise<ItemActResult> {
    return transport.call("personal_agent_item_act", {
      botId,
      itemId,
      act,
      until: until ?? null,
      from,
      expectUpdatedAt,
    })
  }

  /** Take back the owner's act on a matter from the panel (`undo`, the token
   *  the act gave): within ten minutes, while nothing changed since. */
  async function personalAgentItemUndo(
    botId: number | null | undefined,
    itemId: number,
    undo: number
  ): Promise<ItemInfo> {
    return transport.call("personal_agent_item_undo", {
      botId,
      itemId,
      undo,
    })
  }

  /** One codeg window's beat (6.2, 1.12): whether it has the focus, and how
   *  long since the last key or pointer input in it (`null`: none yet).
   *  Whether the owner is in codeg after it. */
  async function personalAgentPresence(
    window: string,
    focused: boolean,
    idleMs: number | null,
    typedMs: number | null = null,
    viewing: number | null = null,
    /** The session (conversation) this window's workspace has in front. */
    viewingConversation: number | null = null
  ): Promise<PersonalAgentPresence> {
    return transport.call("personal_agent_presence", {
      window,
      focused,
      idleMs,
      typedMs,
      viewing,
      viewingConversation,
    })
  }

  /** Hand this device's notification switch and "hide contents" to the
   *  desktop backend, which posts the assistants' notifications itself
   *  (1.13). The local shell's: they are this screen's settings. */
  async function notificationPrefsSync(
    enabled: boolean,
    hideBody: boolean
  ): Promise<void> {
    return getShellTransport().call("notification_prefs_sync", {
      enabled,
      hideBody,
    })
  }

  /** An assistant's avatar as PNGs (base64, no `data:` prefix): the icon of
   *  the notifications the desktop backend posts (1.13), and the strip of
   *  frames its menu bar shows (10.10). `null`: it has none — an old one
   *  goes. */
  async function personalAgentAvatarPng(
    botId: number,
    png: string | null,
    tray: string | null
  ): Promise<void> {
    return transport.call("personal_agent_avatar_png", {
      botId,
      png,
      tray,
    })
  }

  /** The "about you" page (1.12): the owner's time zone, the record's switch,
   *  whether they are in codeg, and the hours codeg sees. */
  /** "Today" (6.3): what waits on the owner anywhere in codeg, what the
   *  assistants keep an eye on, the rest of the day, what was done today. */
  async function personalAgentToday(): Promise<PersonalAgentToday> {
    return transport.call("personal_agent_today", {})
  }

  /** The activity tab's one list (C1): "today", the assistant's open
   *  matters and its routines, merged into four groups by the server, read
   *  from one snapshot. A part that could not be read fails it all. */
  async function personalAgentActivity(
    bot?: number | null
  ): Promise<PersonalAgentActivity> {
    return transport.call("personal_agent_activity", { botId: bot ?? null })
  }

  /** [Ignore] on a row waiting on the owner: `mark` (`ActivityRow.dismiss`),
   *  the row as it stood, out of every list until it moves on. */
  async function personalAgentActivityDismiss(
    mark: string,
    hand?: WorkIgnoreHand | null
  ): Promise<void> {
    return transport.call("personal_agent_activity_dismiss", {
      mark,
      hand: hand ?? null,
    })
  }

  /** [Ignore] on a card waiting on the owner — in the conversation, or its
   *  activity row: the card as it stands waits on nobody until it moves on
   *  (out of the face, the roster and the activity), still answerable. */
  async function personalAgentNoticeIgnore(
    noticeId: number,
    /** What it answers to, as the owner saw it — refused when the card has
     *  moved on since, so what it is now is never hidden by mistake: where it
     *  stood (`phase`), its notice as the row read it (`updatedAt`); and the
     *  row's own mark kept with the card's in one write (`rowMark`), for a
     *  row that waits on more than the card. */
    expect: {
      phase?: string | null
      updatedAt?: string | null
      rowMark?: string | null
      /** The work the row is of, ignored with the card as it stands. */
      hand?: WorkIgnoreHand | null
    }
  ): Promise<void> {
    return transport.call("personal_agent_notice_ignore", {
      noticeId,
      expect,
    })
  }

  /** An assistant's routines, with their latest runs (6.9). */
  async function personalAgentRoutines(
    bot?: number | null
  ): Promise<Routine[]> {
    return transport.call("personal_agent_routines", { botId: bot ?? null })
  }

  /** A routine's runs, newest first. */
  async function personalAgentRoutineRuns(
    routineId: number,
    limit?: number
  ): Promise<RoutineRun[]> {
    return transport.call("personal_agent_routine_runs", {
      routineId,
      limit: limit ?? null,
    })
  }

  /** Save a routine from the editor: made (and run once as a trial) when
   *  `routineId` is null, else changed. `noticeId`: the card it came from. */
  async function personalAgentRoutineSave(
    bot: number | null | undefined,
    routineId: number | null,
    draft: RoutineDraft,
    noticeId?: number | null
  ): Promise<Routine> {
    return transport.call("personal_agent_routine_save", {
      botId: bot ?? null,
      routineId,
      draft,
      noticeId: noticeId ?? null,
    })
  }

  /** Run a routine now, pause, resume or delete it. */
  /** codeg's proposal rules (6.7): muted from a card, lowered after the
   *  owner kept dismissing their cards, and how their cards fared. */
  async function personalAgentRules(): Promise<ProposalRuleView[]> {
    return transport.call("personal_agent_rules", {})
  }

  /** Put a rule codeg lowered back where it was. */
  async function personalAgentRuleReset(
    rule: ProposalRule
  ): Promise<ProposalRuleView[]> {
    return transport.call("personal_agent_rule_reset", { rule })
  }

  async function personalAgentRoutineAct(
    bot: number | null | undefined,
    routineId: number,
    action: RoutineAction
  ): Promise<Routine> {
    return transport.call("personal_agent_routine_act", {
      botId: bot ?? null,
      routineId,
      action,
    })
  }

  async function personalAgentProfile(): Promise<PersonalAgentProfile> {
    return transport.call("personal_agent_profile", {})
  }

  /** The owner changes their profile (5.3): their hours, a project codeg is
   *  not to mind, or clearing what codeg learned. The page comes back anew. */
  async function personalAgentProfileUpdate(
    op: PersonalAgentProfileOp
  ): Promise<PersonalAgentProfile> {
    return transport.call("personal_agent_profile_update", { op })
  }

  /** Each assistant's grade over the last 30 days. */
  async function personalAgentGrades(): Promise<PersonalAgentGrades> {
    return transport.call("personal_agent_grades", {})
  }

  /** The time machine (8.2): what was said and done before, as the
   *  assistants' `history_search` finds it. `since` is `YYYY-MM-DD` or `7d`. */
  async function personalAgentHistorySearch(params: {
    query: string
    scope?: PersonalAgentHistoryScope
    since?: string
    projectId?: number
    limit?: number
  }): Promise<PersonalAgentHistoryResults> {
    return transport.call("personal_agent_history_search", {
      query: params.query,
      scope: params.scope ?? null,
      since: params.since ?? null,
      projectId: params.projectId ?? null,
      limit: params.limit ?? null,
    })
  }

  /** How far the time machine's index is. */
  async function personalAgentHistoryStatus(): Promise<PersonalAgentHistoryStatus> {
    return transport.call("personal_agent_history_status", {})
  }

  /** Build the time machine's index again, from nothing, at once. */
  async function personalAgentHistoryRebuild(): Promise<PersonalAgentHistoryStatus> {
    return transport.call("personal_agent_history_rebuild", {})
  }

  /** Stop one piece of handed-out work from its card (8.5), with what the
   *  card read: the dispatch's version and, for a board task's, the task's
   *  run and version — a card that read it before it changed is told
   *  `changed`, and nothing is stopped. */
  async function personalAgentDispatchStop(
    botId: number | null | undefined,
    dispatchId: number,
    expect: {
      updatedAt?: string | null
      runSeq?: number | null
      taskUpdatedAt?: string | null
    } = {}
  ): Promise<StopReply> {
    return transport.call("personal_agent_dispatch_stop", {
      botId,
      dispatchId,
      expectUpdatedAt: expect.updatedAt ?? null,
      expectRunSeq: expect.runSeq ?? null,
      expectTaskUpdatedAt: expect.taskUpdatedAt ?? null,
    })
  }

  /** The owner answers a piece of work's question or plan approval on an ask
   *  card (7.3.1): the card of the assistant answering it, or its mirror.
   *  The first answer wins; a late one is told whose did. */
  async function personalAgentAskAnswer(params: {
    askId: number
    answer?: QuestionAnswer
    decision?: AskPlanDecision
    feedback?: string | null
  }): Promise<AskAnswerOutcome> {
    return transport.call("personal_agent_ask_answer", {
      askId: params.askId,
      answer: params.answer,
      decision: params.decision,
      feedback: params.feedback ?? undefined,
    })
  }

  /** Where a conversation opens: its project and agent (a session link in a
   *  reply). */
  async function personalAgentConversationTarget(
    conversationId: number
  ): Promise<ConversationTarget> {
    return transport.call("personal_agent_conversation_target", {
      conversationId,
    })
  }

  /** Make a work assistant from a name (4.12). */
  async function personalAgentBotCreate(
    draft: BotCreateDraft
  ): Promise<BotMade> {
    return transport.call("personal_agent_bot_create", { draft })
  }

  /** Copy a work assistant (4.14). */
  async function personalAgentBotCopy(
    botId: number,
    name: string,
    locale: string
  ): Promise<BotMade> {
    return transport.call("personal_agent_bot_copy", {
      botId,
      name,
      locale,
    })
  }

  /** What deleting a work assistant touches. */
  async function personalAgentBotImpact(botId: number): Promise<BotImpact> {
    return transport.call("personal_agent_bot_impact", { botId })
  }

  async function personalAgentBotDelete(
    botId: number,
    options: BotDeleteOptions
  ): Promise<void> {
    return transport.call("personal_agent_bot_delete", { botId, options })
  }

  /** An answer on a choice card: a choice's key (with `projectId` when it asks
   *  for one), or the owner's own words. */
  async function personalAgentChoiceAnswer(
    noticeId: number,
    answer: {
      key?: string
      text?: string
      projectId?: number | null
      /** A card of several questions, answered whole (none: skipped). */
      answers?: PersonalAgentChoicePick[]
    },
    bot?: number | null
  ): Promise<TimelineRow> {
    return transport.call("personal_agent_choice_answer", {
      noticeId,
      key: answer.key ?? null,
      text: answer.text ?? null,
      projectId: answer.projectId ?? null,
      answers: answer.answers ?? null,
      botId: bot ?? null,
    })
  }

  /** The projects the assistants may keep an eye on (`prefs.projects`):
   *  each open project and its forge as this machine knows it — nothing
   *  asked of a forge. */
  async function personalAgentMeetProjects(): Promise<
    PersonalAgentMeetProject[]
  > {
    return transport.call("personal_agent_meet_projects", {})
  }

  /** [Find one] on the card asking to find one thing: codeg looks in the
   *  projects watched for one thing to help with at once (5.4). */
  async function personalAgentStarter(
    noticeId: number,
    bot?: number | null
  ): Promise<TimelineRow> {
    return transport.call("personal_agent_starter", {
      noticeId,
      botId: bot ?? null,
    })
  }

  /** A thread between assistants, as assistant `bot` sees it. */
  async function personalAgentThread(
    threadId: number,
    bot?: number | null
  ): Promise<ThreadView> {
    return transport.call("personal_agent_thread", {
      threadId,
      botId: bot ?? null,
    })
  }

  async function personalAgentCompact(bot?: number | null): Promise<void> {
    return transport.call("personal_agent_compact", { botId: bot ?? null })
  }

  async function personalAgentNewSession(bot?: number | null): Promise<void> {
    return transport.call("personal_agent_new_session", {
      botId: bot ?? null,
    })
  }

  async function personalAgentResumeAutoCompact(
    bot?: number | null
  ): Promise<void> {
    return transport.call("personal_agent_resume_auto_compact", {
      botId: bot ?? null,
    })
  }

  async function personalAgentKeepalive(bot?: number | null): Promise<void> {
    return transport.call("personal_agent_keepalive", { botId: bot ?? null })
  }

  async function personalAgentResend(
    rowId: number,
    bot?: number | null
  ): Promise<TimelineRow> {
    return transport.call("personal_agent_resend", {
      rowId,
      botId: bot ?? null,
    })
  }

  /** The owner has seen the timeline up to row `upTo`. */
  async function personalAgentMarkSeen(
    upTo: number,
    bot?: number | null
  ): Promise<void> {
    return transport.call("personal_agent_mark_seen", {
      upTo,
      botId: bot ?? null,
    })
  }

  /** The owner's answer on a native card: `accept` runs what it holds as the
   *  card shows it (a proposal; an uncertain step, again), `dismiss` closes it.
   *  Resolves to the card's row as it now stands — `acting` while what it runs
   *  is still on its way. */
  async function personalAgentNoticeAct(
    noticeId: number,
    /** `accept` / `dismiss`; a stop card's `stop:<message id>`; a changed
     *  card's `undo`, or `undo:<assistant id>` for one assistant it made, and
     *  a suggested team's `accept:<templates>`; a reminder card's `done`,
     *  `snooze:<15m|1h|tomorrow>` or `hand_over`; getting to know the owner:
     *  the projects card's `skip`, the first-thing card's `hand` (with its
     *  words), `next` and `dismiss`, and `done` or `team` on what the
     *  assistants do on their own; an acceptance card's `revise` (send it
     *  back with the card's words), `accept` or `recheck` (7.5). */
    action: NoticeAction,
    bot?: number | null,
    /** `hand_over` and `hand`: the owner's words, posted as their message
     *  quoting the card. */
    text?: string,
    /** `hand_over` from a matter's row: the matter's `updated_at` as the
     *  button read it — refused (`matterErrors.changed`), nothing handed
     *  over, when it was written since. */
    expectUpdatedAt: string | null = null
  ): Promise<TimelineRow> {
    return transport.call("personal_agent_notice_act", {
      noticeId,
      action,
      botId: bot ?? null,
      text: text ?? null,
      expectUpdatedAt,
    })
  }

  async function personalAgentAnswerQuestion(
    questionId: string,
    answer: QuestionAnswer,
    bot?: number | null
  ): Promise<void> {
    return transport.call("personal_agent_answer_question", {
      questionId,
      answer,
      botId: bot ?? null,
    })
  }

  async function personalAgentAnswerPlan(
    approvalId: string,
    answer: PlanApprovalAnswer,
    bot?: number | null
  ): Promise<void> {
    return transport.call("personal_agent_answer_plan", {
      approvalId,
      answer,
      botId: bot ?? null,
    })
  }

  async function personalAgentRespondPermission(
    requestId: string,
    optionId: string,
    bot?: number | null
  ): Promise<void> {
    return permissionAnswerOrThrow(
      await personalAgentRespondPermissionSettlement(requestId, optionId, bot)
    )
  }

  async function personalAgentItems(
    status?: "active" | "all" | "done",
    bot?: number | null
  ): Promise<ItemInfo[]> {
    return transport.call("personal_agent_items", {
      status: status ?? null,
      botId: bot ?? null,
    })
  }

  /** Dispatches newest first: these `ids`, or the latest `limit` of `mode`. */
  async function personalAgentDispatches(
    mode?: DispatchMode | null,
    limit?: number | null,
    ids?: number[] | null,
    bot?: number | null
  ): Promise<DispatchInfo[]> {
    return transport.call("personal_agent_dispatches", {
      mode: mode ?? null,
      limit: limit ?? null,
      ids: ids ?? null,
      botId: bot ?? null,
    })
  }

  async function personalAgentStats(
    days?: number,
    bot?: number | null
  ): Promise<PersonalAgentStats> {
    return transport.call("personal_agent_stats", {
      days: days ?? null,
      botId: bot ?? null,
    })
  }

  async function personalAgentFiles(
    bot?: number | null
  ): Promise<PersonalAgentFile[]> {
    return transport.call("personal_agent_files", { botId: bot ?? null })
  }

  async function personalAgentFileSave(
    name: string,
    content: string,
    bot?: number | null
  ): Promise<void> {
    return transport.call("personal_agent_file_save", {
      name,
      content,
      botId: bot ?? null,
    })
  }

  /** A memory entry (`memory/<name>.md`), with the lines of the index that
   *  link to it; or a process skill (`process-skills/<name>/SKILL.md`), its folder. */
  async function personalAgentFileDelete(
    name: string,
    bot?: number | null
  ): Promise<void> {
    return transport.call("personal_agent_file_delete", {
      name,
      botId: bot ?? null,
    })
  }

  /** Turn one of an assistant's process skills (`name`, its folder) on or
   *  off (7.8): off, it is kept and not loaded. */
  async function personalAgentSkillSwitch(
    name: string,
    on: boolean,
    bot?: number | null
  ): Promise<void> {
    return transport.call("personal_agent_skill_switch", {
      name,
      on,
      botId: bot ?? null,
    })
  }

  /** "Is this right?" (10.3): have a message of an ordinary conversation
   *  checked — its last check, or (with `again`, once that one is over) a new
   *  one, handed out by the primary at once. `message` is all of it (its
   *  fingerprint is of all of it); `asked`, the owner's message it answered;
   *  `quote`, the sentence of it they selected. */
  async function personalAgentCheckMessage(args: {
    conversationId: number
    message: string
    asked?: string | null
    quote?: string | null
    again?: boolean
  }): Promise<MessageCheck> {
    return transport.call("personal_agent_check_message", {
      conversationId: args.conversationId,
      message: args.message,
      asked: args.asked ?? null,
      quote: args.quote ?? null,
      again: args.again ?? false,
    })
  }

  /** The latest check of each message of a conversation (10.3). */
  async function personalAgentChecks(
    conversationId: number
  ): Promise<MessageCheck[]> {
    return transport.call("personal_agent_checks", { conversationId })
  }

  /** `null` returns to the data directory's default. `locale` is the UI's: the
   *  language of the template files of a directory made anew. */
  async function personalAgentSetWorkdir(
    path: string | null,
    locale?: string,
    bot?: number | null
  ): Promise<PersonalAgentInfo> {
    return transport.call("personal_agent_set_workdir", {
      path,
      locale,
      botId: bot ?? null,
    })
  }

  /** Fetch the message navigator's outline of the history before `beforeIndex`. */
  async function getFolderConversationOutline(
    conversationId: number,
    beforeIndex: number
  ): Promise<ConversationOutline> {
    return transport.call("get_folder_conversation_outline", {
      conversationId,
      beforeIndex,
    })
  }

  /**
   * Have an agent write a message for the commit `gitCommit(path, …, files)`
   * would make. Runs as long as the agent takes — there is no deadline on the
   * backend — so the call waits well past the transport defaults (60 s on web,
   * 30 s through the remote-desktop proxy); stop it with
   * `gitGenerateCommitMessageCancel(requestId)`.
   */
  async function gitGenerateCommitMessage(params: {
    requestId: string
    path: string
    folderId: number | null
    files: string[]
    draft: string | null
    fallbackAgent: AgentType | null
  }): Promise<GeneratedCommitMessage> {
    return transport.call(
      "git_generate_commit_message",
      {
        requestId: params.requestId,
        path: params.path,
        folderId: params.folderId,
        files: params.files,
        draft: params.draft,
        fallbackAgent: params.fallbackAgent,
      },
      { timeoutMs: 30 * 60_000 }
    )
  }

  /** Stop the generation started under `requestId` (a no-op once it ended). */
  async function gitGenerateCommitMessageCancel(
    requestId: string
  ): Promise<void> {
    return transport.call("git_generate_commit_message_cancel", {
      requestId,
    })
  }

  /** A project folder's own settings — `null` while it follows the global ones
   *  — or with `folderId` null the global settings. */
  async function getCommitMessageSettings(
    folderId: number | null
  ): Promise<CommitMessageSettings | null> {
    return transport.call("get_commit_message_settings", { folderId })
  }

  /** Save a project folder's own settings, or with `folderId` null the global
   *  ones. */
  async function setCommitMessageSettings(
    folderId: number | null,
    settings: CommitMessageSettings
  ): Promise<CommitMessageSettings> {
    return transport.call("set_commit_message_settings", {
      folderId,
      settings,
    })
  }

  /** Drop a project folder's own settings: it follows the global ones again. */
  async function deleteCommitMessageSettings(folderId: number): Promise<void> {
    return transport.call("delete_commit_message_settings", { folderId })
  }

  /**
   * Run a shell command detached on THIS desktop machine, even from a
   * remote-desktop window — hence the shell transport. `folderPath` (the folder's
   * path on its own host) and `remoteHost` reach the command as
   * `$CODEG_FOLDER_PATH` / `$CODEG_REMOTE_HOST`. `remoteHost` is non-null exactly
   * in a remote-desktop window (empty when its host's name can't be read): the
   * backend then treats `folderPath` as the remote server's, not this machine's.
   * It runs in `workingDir` when that is a directory on this machine, else in
   * the home directory. Desktop only.
   */
  async function runLocalCommand(
    command: string,
    folderPath: string,
    remoteHost: string | null,
    workingDir: string | null
  ): Promise<void> {
    return shellTransport().call("run_local_command", {
      command,
      folderPath,
      remoteHost,
      workingDir,
    })
  }

  /** Put a reviewed / failed task aside to handle later ("以后处理" — it waits
   *  under Done), or bring it back to "needs you". No status change: a follow-up,
   *  retry or merge picks a deferred task back up on its own. */
  async function workTaskDefer(id: number, deferred: boolean): Promise<void> {
    return transport.call("work_task_defer", { id, deferred })
  }

  /** Whether `codeg-cli` on this machine can reach this runtime. */
  async function getCliAccessStatus(): Promise<CliAccessStatus> {
    return transport.call("cli_access_status")
  }

  /** Turn command-line access on or off; applied at once. */
  async function setCliAccessEnabled(
    enabled: boolean,
    options?: CallOptions
  ): Promise<CliAccessStatus> {
    return transport.call("cli_access_set_enabled", { enabled }, options)
  }

  /** Desktop only: whether this app's `codeg-cli` is on the user's PATH. Asked
   *  of this window's own app, even one bound to a remote server. */
  async function getCliToolStatus(): Promise<CliToolStatus> {
    return shellTransport().call("cli_tool_status")
  }

  /** Desktop only: put this app's `codeg-cli` on the user's PATH. On macOS
   *  this may ask for an administrator's password. */
  async function installCliTool(): Promise<CliToolStatus> {
    return shellTransport().call("cli_tool_install")
  }

  /** Where auto-processing stands for one folder: the last scan's report, the
   *  next scheduled scan, the last webhook delivery. */
  async function forgeAutoStatus(folderId: number): Promise<ForgeAutoStatus> {
    return transport.call("forge_auto_status", { folderId })
  }

  /** Scan one folder now with its SAVED rules, and get back what the scan did.
   *  Resolves once the scan has finished. */
  async function forgeAutoScanNow(
    folderId: number
  ): Promise<ForgeAutoScanReport> {
    return transport.call("forge_auto_scan_now", { folderId })
  }

  async function acpPromptOutcome(
    connectionId: string,
    blocks: PromptInputBlock[],
    opts: {
      folderId?: number | null
      conversationId?: number | null
      clientMessageId?: string | null
      rewind?: PromptRewindTarget | null
      promptHandle?: PromptHandle | null
    } = {}
  ): Promise<PromptSendOutcome> {
    try {
      const raw = await transport.call<unknown>("acp_prompt", {
        connectionId,
        // Strip in every mode where the prompt leaves through an HTTP body:
        // pure web (`!isDesktop`) and desktop-attached-to-remote-workspace.
        blocks: stripUploadedImagePayloads(
          blocks,
          !isDesktop() || remoteConnectionId !== null
        ),
        folderId: opts.folderId ?? null,
        conversationId: opts.conversationId ?? null,
        clientMessageId: opts.clientMessageId ?? null,
        ...(opts.rewind ? { rewind: opts.rewind } : {}),
        ...(opts.promptHandle ? { promptHandle: opts.promptHandle } : {}),
      })
      return readPromptOutcome(raw)
    } catch (e) {
      if (isTurnInProgressRejection(e)) throw new TurnBusyError()
      throw asConversationMovedError(e) ?? asRewindRefusedError(e) ?? e
    }
  }

  async function acpRespondPermissionSettlement(
    connectionId: string,
    requestId: string,
    optionId: string
  ): Promise<PermissionSettlement> {
    const raw = await transport.call<unknown>("acp_respond_permission", {
      connectionId,
      requestId,
      optionId,
    })
    return readPermissionSettlement(raw)
  }

  async function acpCursorTrustWorkspace(path: string): Promise<string> {
    return transport.call("acp_cursor_trust_workspace", { path })
  }

  async function personalAgentRespondPermissionSettlement(
    requestId: string,
    optionId: string,
    bot?: number | null
  ): Promise<PermissionSettlement> {
    const raw = await transport.call<unknown>(
      "personal_agent_respond_permission",
      {
        requestId,
        optionId,
        botId: bot ?? null,
      }
    )
    return readPermissionSettlement(raw)
  }

  async function usageLimitsSnapshot(): Promise<UsageLimitsSnapshot> {
    return transport.call("usage_limits_snapshot")
  }

  async function usageLimitsRefresh(
    options: { ids?: string[]; manual?: boolean } = {}
  ): Promise<UsageLimitsSnapshot> {
    return transport.call("usage_limits_refresh", {
      ids: options.ids ?? null,
      manual: options.manual ?? false,
    })
  }

  async function usageLimitsSaveSettings(
    settings: UsageLimitsSettings
  ): Promise<UsageLimitsSnapshot> {
    return transport.call("usage_limits_save_settings", { settings })
  }

  async function workTaskGeneratePrText(params: {
    requestId: string
    taskId: number
    expectRunSeq: number | null
    /** The issues ticked in the dialog, while the task's closing list is not
     *  fixed yet. */
    closes: number[] | null
    /** The delivery will commit the worktree's leftovers too. */
    includeUncommitted: boolean
    draft: boolean
    titleHint: string | null
    bodyHint: string | null
  }): Promise<GeneratedPrText> {
    return transport.call(
      "work_task_generate_pr_text",
      {
        requestId: params.requestId,
        taskId: params.taskId,
        expectRunSeq: params.expectRunSeq,
        closes: params.closes,
        includeUncommitted: params.includeUncommitted,
        draft: params.draft,
        titleHint: params.titleHint,
        bodyHint: params.bodyHint,
      },
      { timeoutMs: 30 * 60_000 }
    )
  }

  async function workTaskGeneratePrTextCancel(
    requestId: string
  ): Promise<void> {
    return transport.call("work_task_generate_pr_text_cancel", {
      requestId,
    })
  }

  async function getPrTextSettings(
    folderId: number | null
  ): Promise<PrTextSettings | null> {
    return transport.call("get_pr_text_settings", { folderId })
  }

  async function setPrTextSettings(
    folderId: number | null,
    settings: PrTextSettings
  ): Promise<PrTextSettings> {
    return transport.call("set_pr_text_settings", { folderId, settings })
  }

  async function deletePrTextSettings(folderId: number): Promise<void> {
    return transport.call("delete_pr_text_settings", { folderId })
  }

  async function workTaskGuide(
    id: number,
    text: string,
    blocks?: PromptInputBlock[] | null,
    /** The run it was written for: a task run again since is refused. */
    expectRunSeq?: number
  ): Promise<WorkTaskGuideDelivery> {
    return transport.call("work_task_guide", {
      id,
      text,
      blocks: stripUploadedTaskBlocks(blocks),
      ...(expectRunSeq === undefined ? {} : { expectRunSeq }),
    })
  }

  async function workTaskAddNote(
    id: number,
    text: string,
    blocks?: PromptInputBlock[] | null
  ): Promise<void> {
    return transport.call("work_task_add_note", {
      id,
      text,
      blocks: stripUploadedTaskBlocks(blocks),
    })
  }

  async function submitSessionFeedbackOutcome(
    connectionId: string,
    text: string,
    blocks?: PromptInputBlock[] | null
  ): Promise<FeedbackSubmitOutcome> {
    const raw = await transport.call<unknown>("submit_session_feedback", {
      connectionId,
      text,
      blocks:
        blocks && blocks.length > 0
          ? stripUploadedImagePayloads(
              blocks,
              !isDesktop() || remoteConnectionId !== null
            )
          : null,
    })
    return readFeedbackOutcome(raw)
  }

  async function exchangeSessionFeedbackHandle(
    connectionId: string,
    feedbackId: string
  ): Promise<PromptReroute> {
    return transport.call<PromptReroute>("exchange_session_feedback_handle", {
      connectionId,
      feedbackId,
    })
  }

  async function acpGetPromptOriginal(
    conversationId: number,
    sendId: string
  ): Promise<PromptOriginal | null> {
    return transport.call<PromptOriginal | null>("acp_get_prompt_original", {
      conversationId,
      sendId,
    })
  }

  return {
    acpPromptOutcome,
    acpRespondPermissionSettlement,
    acpCursorTrustWorkspace,
    personalAgentRespondPermissionSettlement,
    usageLimitsSnapshot,
    usageLimitsRefresh,
    usageLimitsSaveSettings,
    workTaskGeneratePrText,
    workTaskGeneratePrTextCancel,
    getPrTextSettings,
    setPrTextSettings,
    deletePrTextSettings,
    workTaskGuide,
    workTaskAddNote,
    submitSessionFeedbackOutcome,
    exchangeSessionFeedbackHandle,
    acpGetPromptOriginal,
    acpUpdateSystemAgent,
    assistantList,
    personalAgentGet,
    personalAgentSave,
    personalAgentTimeline,
    personalAgentTimelineRows,
    personalAgentTimelineUpdatedSince,
    personalAgentSend,
    personalAgentCardAct,
    personalAgentCancel,
    personalAgentWorkRetry,
    personalAgentDispatchHand,
    personalAgentPrMerge,
    personalAgentMessageNudge,
    personalAgentCancelTurn,
    personalAgentStopAll,
    personalAgentSettingsPatch,
    personalAgentBots,
    personalAgentOutputs,
    personalAgentOutputRead,
    personalAgentRosterAct,
    personalAgentTurnSteps,
    personalAgentItemAct,
    personalAgentItemUndo,
    personalAgentPresence,
    notificationPrefsSync,
    personalAgentAvatarPng,
    personalAgentToday,
    personalAgentActivity,
    personalAgentActivityDismiss,
    personalAgentNoticeIgnore,
    personalAgentRoutines,
    personalAgentRoutineRuns,
    personalAgentRoutineSave,
    personalAgentRules,
    personalAgentRuleReset,
    personalAgentRoutineAct,
    personalAgentProfile,
    personalAgentProfileUpdate,
    personalAgentGrades,
    personalAgentHistorySearch,
    personalAgentHistoryStatus,
    personalAgentHistoryRebuild,
    personalAgentDispatchStop,
    personalAgentAskAnswer,
    personalAgentConversationTarget,
    personalAgentBotCreate,
    personalAgentBotCopy,
    personalAgentBotImpact,
    personalAgentBotDelete,
    personalAgentChoiceAnswer,
    personalAgentMeetProjects,
    personalAgentStarter,
    personalAgentThread,
    personalAgentCompact,
    personalAgentNewSession,
    personalAgentResumeAutoCompact,
    personalAgentKeepalive,
    personalAgentResend,
    personalAgentMarkSeen,
    personalAgentNoticeAct,
    personalAgentAnswerQuestion,
    personalAgentAnswerPlan,
    personalAgentRespondPermission,
    personalAgentItems,
    personalAgentDispatches,
    personalAgentStats,
    personalAgentFiles,
    personalAgentFileSave,
    personalAgentFileDelete,
    personalAgentSkillSwitch,
    personalAgentCheckMessage,
    personalAgentChecks,
    personalAgentSetWorkdir,
    getFolderConversationOutline,
    gitGenerateCommitMessage,
    gitGenerateCommitMessageCancel,
    getCommitMessageSettings,
    setCommitMessageSettings,
    deleteCommitMessageSettings,
    runLocalCommand,
    workTaskDefer,
    workTaskSetWriteback,
    getCliAccessStatus,
    setCliAccessEnabled,
    getCliToolStatus,
    installCliTool,
    forgeAutoStatus,
    forgeAutoScanNow,
    renewOfficeWatch,
    listenAttachmentUploadProgress,
    listConversations,
    getConversation,
    listFolders,
    getStats,
    getSidebarData,
    acpConnect,
    acpSetComposerMode,
    loadDeepSeekProviderRoutes,
    updateDeepSeekProviderRoutes,
    acpPrompt,
    acpSetMode,
    acpSetConfigOption,
    acpGoalControl,
    acpCancel,
    acpFork,
    acpStopAsyncTask,
    acpRespondPermission,
    acpAnswerQuestion,
    acpAnswerPlanApproval,
    acpDisconnect,
    acpTouchConnection,
    acpListConnections,
    acpGetSessionSnapshot,
    acpGetSessionSnapshotByConversation,
    acpFindConnectionForConversation,
    acpListAgents,
    acpGetAgentStatus,
    acpEnvDiagnostics,
    acpClearBinaryCache,
    acpDownloadAgentBinary,
    acpInstallUvTool,
    acpDetectAgentLocalVersion,
    acpFetchAgentLatestRelease,
    acpPrepareNpxAgent,
    acpUninstallAgent,
    acpUpdateAgentPreferences,
    acpUpdateAgentEnv,
    acpUpdateAgentConfig,
    acpQoderAuthStatus,
    acpCursorAuthStatus,
    acpCursorListModels,
    acpUpdateHermesConfig,
    acpUpdateKimiCodeConfig,
    acpUpdatePiConfig,
    loadPiConfig,
    listPiModelCapabilities,
    loadDeepSeekModelCatalog,
    updateDeepSeekModelCatalog,
    acpValidatePiCommand,
    acpAntigravityLoginStart,
    acpAntigravityLoginFinish,
    acpAntigravityLoginCancel,
    acpAntigravitySignOut,
    acpPiProjectTrustState,
    acpPiSetProjectTrust,
    acpPiAcknowledgeProjectTrust,
    acpPiListTrustEntries,
    acpInstallPiBinary,
    acpUninstallPiBinary,
    acpOpenHermesSetupTerminal,
    acpRevealHermesHome,
    acpReorderAgents,
    acpListCustomAgents,
    acpSaveCustomAgent,
    acpPatchCustomAgent,
    acpDeleteCustomAgent,
    acpFetchRegistryCatalog,
    acpAddRegistryAgent,
    acpCurrentPlatform,
    codexRequestDeviceCode,
    codexPollDeviceCode,
    acpPreflight,
    opencodeListPlugins,
    opencodeProviderCatalog,
    codexBundledCatalog,
    opencodeListIntegrations,
    opencodeConnectKey,
    opencodeDisconnectProvider,
    codexFetchEndpointCatalog,
    codexCatalogPlanPreview,
    codexEndpointCatalogPublished,
    codexEndpointCatalogCached,
    codexEndpointCatalogStatus,
    codexRefreshEndpointCatalog,
    opencodeAddPlugin,
    opencodeRemovePlugin,
    acpListAgentSkills,
    acpListAgentRuntimeSkills,
    acpReadAgentSkill,
    acpSaveAgentSkill,
    acpDeleteAgentSkill,
    expertsList,
    expertsListAllInstallStatuses,
    expertsApplyLinks,
    expertsReadContent,
    expertsOpenCentralDir,
    scienceList,
    scienceListAllInstallStatuses,
    scienceApplyLinks,
    scienceReadContent,
    customList,
    customListAllInstallStatuses,
    customApplyLinks,
    customReadSkill,
    customCreateSkill,
    customSaveSkill,
    customDuplicateSkill,
    customImportSkill,
    customImportFromAgent,
    customDeleteSkills,
    officecliDetect,
    officecliInstall,
    officecliUninstall,
    officecliListSkills,
    officecliSyncSkills,
    officecliSkillListAllInstallStatuses,
    officecliSkillApplyLinks,
    officecliSkillReadContent,
    officecliRenderHtml,
    startOfficeWatch,
    stopOfficeWatch,
    getSystemProxySettings,
    updateSystemProxySettings,
    getSystemLanguageSettings,
    updateSystemLanguageSettings,
    getSystemTerminalSettings,
    updateSystemTerminalSettings,
    getAvailableTerminalShells,
    probeTerminalShellPath,
    getSystemRenderingSettings,
    updateSystemRenderingSettings,
    getSystemAutostartSettings,
    updateSystemAutostartSettings,
    getSystemCloseBehaviorSettings,
    updateSystemCloseBehaviorSettings,
    resolveCloseRequest,
    listenCloseRequest,
    getLogSettings,
    setLogSettings,
    getRecentLogs,
    listLogFiles,
    openLogsDir,
    readLogFile,
    subscribeLogAppended,
    subscribeLogSettingsChanged,
    detectGit,
    testGitPath,
    getGitSettings,
    updateGitSettings,
    getGitHubAccounts,
    validateGitHubToken,
    validateGitLabToken,
    validateGiteaToken,
    validateCnbToken,
    updateGitHubAccounts,
    saveAccountToken,
    getAccountToken,
    deleteAccountToken,
    mcpScanLocal,
    mcpListMarketplaces,
    mcpSearchMarketplace,
    mcpGetMarketplaceServerDetail,
    mcpInstallFromMarketplace,
    mcpUpsertLocalServer,
    mcpSetServerApps,
    mcpRemoveServer,
    loadFolderHistory,
    listRepositoryProjectIdentities,
    getFolder,
    listAllConversations,
    listChildConversations,
    listOpenedTabs,
    saveOpenedTabs,
    listOpenFolderDetails,
    listAllFolderDetails,
    openFolderById,
    removeFolderFromWorkspace,
    listFolderGroups,
    createFolderGroup,
    updateFolderGroup,
    deleteFolderGroup,
    applySidebarLayout,
    setFolderGroup,
    listConversationTags,
    createConversationTag,
    updateConversationTag,
    deleteConversationTag,
    reorderConversationTags,
    getConversationBranchTag,
    updateConversationBranchTag,
    updateConversationTags,
    updateFolderColor,
    updateFolderAlias,
    updateFolderDefaultAgent,
    importLocalConversations,
    scanImportableSessions,
    importSelectedSessions,
    getFolderConversation,
    getFolderConversationTurns,
    removeFolderFromHistory,
    createFolderDirectory,
    cloneRepository,
    getGitBranch,
    getGitHead,
    gitInit,
    gitPull,
    gitStartPullMerge,
    gitHasMergeHead,
    gitFetch,
    gitUpdateBranch,
    gitPushInfo,
    gitPush,
    gitNewBranch,
    gitWorktreeAdd,
    gitCheckout,
    gitListBranches,
    gitListAllBranches,
    gitMerge,
    gitRebase,
    gitDeleteBranch,
    gitRemoveWorktree,
    gitDeleteRemoteBranch,
    gitListConflicts,
    gitConflictFileVersions,
    gitResolveConflict,
    gitAbortOperation,
    gitContinueOperation,
    openMergeWindow,
    openStashWindow,
    openPushWindow,
    gitStashPush,
    gitStashPop,
    gitStashList,
    gitStashApply,
    gitStashDrop,
    gitStashClear,
    gitStashShow,
    gitListRemotes,
    gitFetchRemote,
    gitAddRemote,
    gitRemoveRemote,
    gitSetRemoteUrl,
    gitStatus,
    gitDiff,
    gitDiffWithBranch,
    gitShowDiff,
    gitShowFile,
    gitShowFileBase64,
    gitIsTracked,
    gitCommit,
    gitRollbackFile,
    gitAddFiles,
    listFolderLinks,
    previewFolderLinks,
    createFolderLinks,
    renameFolderLink,
    repairFolderLink,
    removeFolderLink,
    canvasListBoards,
    canvasCreateBoard,
    canvasUpdateBoard,
    canvasDeleteBoard,
    canvasListNodes,
    canvasCreateNode,
    canvasGroupIntoRegion,
    canvasUpdateNode,
    canvasMoveNodes,
    canvasDetachMember,
    canvasDeleteNode,
    canvasDeleteNodes,
    openFolder,
    openInCode,
    openWorktreeFolder,
    resolveWorktreeFolder,
    openCommitWindow,
    openSettingsWindow,
    openImportSessionsWindow,
    openProjectBootWindow,
    openFolderInWorkspace,
    detectPackageManager,
    createShadcnProject,
    detectHyperframesSkills,
    installHyperframesSkills,
    createHyperframesProject,
    createConversation,
    createAskConversation,
    listAskConversations,
    listCheckConversations,
    detachAskConversation,
    createChatConversation,
    createChatDir,
    updateConversationStatus,
    updateConversationTitle,
    updateConversationPinned,
    getInboxSummary,
    markConversationRead,
    deleteConversation,
    moveConversations,
    listFolderCommands,
    createFolderCommand,
    updateFolderCommand,
    deleteFolderCommand,
    reorderFolderCommands,
    bootstrapFolderCommandsFromPackageJson,
    quickMessagesList,
    quickMessagesCreate,
    quickMessagesUpdate,
    quickMessagesDelete,
    quickMessagesReorder,
    tokenUsageReport,
    tokenUsageFacets,
    tokenUsageStatus,
    tokenUsageSync,
    automationList,
    automationGet,
    automationRuns,
    automationCreate,
    automationUpdate,
    automationSetEnabled,
    automationDelete,
    automationMarkSeen,
    automationComputeNextRun,
    automationRunNow,
    automationCancelRun,
    workTaskList,
    workTaskGet,
    workTaskEvents,
    workTaskCreate,
    workTaskUpdate,
    workTaskReorder,
    workTaskDelete,
    workTaskStart,
    workTaskRetry,
    workTaskRequeue,
    workTaskSchedule,
    workTaskReturn,
    workTaskCancel,
    workTaskMerge,
    workTaskDeliverPr,
    workTaskStopBackgroundWait,
    workTaskMergeUnqueue,
    workTaskComplete,
    workTaskArchive,
    workTaskCleanup,
    workTaskDiff,
    workTaskChangedFiles,
    workTaskUncommittedFiles,
    workTaskSettingsEffective,
    workTaskSettingsGet,
    workTaskSettingsGetOwn,
    workTaskSettingsSet,
    workTaskSettingsDelete,
    workTaskTemplateList,
    workTaskTemplateSave,
    workTaskTemplateDelete,
    getHomeDirectory,
    listDirectoryEntries,
    createDirectory,
    listDirectoryWithFiles,
    uploadAttachment,
    uploadLocalPathToRemote,
    isWorkspaceFileApiAvailable,
    uploadWorkspaceFile,
    uploadWorkspaceLocalPathsToRemote,
    listenWorkspaceTransferProgress,
    cancelWorkspaceTransfer,
    downloadWorkspaceFile,
    downloadWorkspaceDir,
    getFileTree,
    listWorkspaceFiles,
    prepareWorkspaceFileSearch,
    searchWorkspaceFiles,
    startWorkspaceStateStream,
    stopWorkspaceStateStream,
    getWorkspaceSnapshot,
    readFileBase64,
    readWorkspaceFileBase64,
    readFilePreview,
    readFileForEdit,
    saveFileContent,
    saveFileCopy,
    renameFileTreeEntry,
    moveFileTreeEntry,
    deleteFileTreeEntry,
    createFileTreeEntry,
    gitLog,
    gitCurrentUser,
    gitCommitFiles,
    gitSearchAuthors,
    gitCommitBranches,
    gitReset,
    terminalSpawn,
    terminalWrite,
    terminalResize,
    terminalSnapshot,
    terminalKill,
    terminalStop,
    terminalList,
    startWebServer,
    stopWebServer,
    getWebServerStatus,
    getWebServiceConfig,
    updateWebServiceConfig,
    probeWebServicePort,
    listChatChannels,
    createChatChannel,
    updateChatChannel,
    deleteChatChannel,
    saveChatChannelToken,
    getChatChannelHasToken,
    deleteChatChannelToken,
    connectChatChannel,
    disconnectChatChannel,
    testChatChannel,
    getChatChannelStatus,
    listChatChannelMessages,
    getChatCommandPrefix,
    setChatCommandPrefix,
    getChatEventFilter,
    setChatEventFilter,
    getChatEventWebhooks,
    setChatEventWebhooks,
    getChatEventTopLevelOnly,
    setChatEventTopLevelOnly,
    getChatMessageLanguage,
    setChatMessageLanguage,
    weixinGetQrcode,
    weixinCheckQrcode,
    listModelProviders,
    createModelProvider,
    updateModelProvider,
    deleteModelProvider,
    acpUpdateClaudeModelPicker,
    listProviderModels,
    getSrnInstanceAccount,
    checkSrnInstanceOnline,
    srnAccountSummary,
    cancelSrnInstanceSignIn,
    signOutSrnInstance,
    signInSrnInstanceOnDesktop,
    reopenSrnInstanceSignIn,
    beginSrnInstanceLogin,
    completeSrnInstanceLogin,
    getDelegationSettings,
    setDelegationSettings,
    getCodegMcpServiceStatus,
    startCodegMcpService,
    setCodegMcpToolGroup,
    generativeUiSkillInfo,
    generativeUiListAllInstallStatuses,
    generativeUiApplyLinks,
    generativeUiReadContent,
    getFeedbackSettings,
    setFeedbackSettings,
    submitSessionFeedback,
    getQuestionSettings,
    setQuestionSettings,
    getSessionInfoSettings,
    setSessionInfoSettings,
    getBrowserToolsSettings,
    setBrowserToolsSettings,
    getChatAuthoringSettings,
    setChatAuthoringSettings,
    describeAgentOptions,
    listenBackupProgress,
    cancelBackup,
    exportBackupDesktop,
    exportBackupWeb,
    uploadBackupWeb,
    prepareBackupSourceDesktop,
    prepareBackupSourceWeb,
    releaseBackupSource,
    stageRestoreDesktop,
    stageRestoreWeb,
    scanExternalConflicts,
    backupActiveAgents,
    listSafetySnapshots,
    rollbackToSnapshot,
    discardPendingRestore,
    folderForgeRemote,
    forgeListIssues,
    forgeIssueDetail,
    forgeReadImage,
    forgeTabCount,
    forgeListLabels,
    forgeListComments,
    forgeCreateComment,
    forgeSetItemState,
    forgeCreateIssue,
    forgeChangeDetail,
    forgeCheckSummaries,
    forgeApproveWorkflows,
    forgeChangeFiles,
    forgeIdentity,
    forgeMergeOptions,
    forgeMergeChange,
    workTaskCreateFromForge,
    workTaskCreateFromForgeIssues,
    workTaskLookupBySource,
    forgeSettingsGet,
    forgeSettingsSet,
    stripUploadedImagePayloads,
    isEmptyAttachmentError,
    isUploadAbortError,
    ...createAcademicApi(transport),
  }
}

export type BackendApi = ReturnType<typeof createBackendApi>

/** Compatibility entry points for a single-backend page. Scoped workspaces use the factory. */
function getDefaultBackendApi() {
  const remoteConnectionId = getActiveRemoteConnectionId()
  const remote =
    remoteConnectionId !== null ? getActiveRemoteTransportConfig() : null
  return createBackendApi({
    name: remote?.name,
    transport: getTransport(),
    shellTransport:
      remoteConnectionId !== null ? getShellTransport() : undefined,
    remoteConnectionId,
    baseUrl: remote?.baseUrl ?? getServerBaseUrl(),
    token: remote?.token,
    configRevision: remote?.configRevision,
    windowInstanceId: remote?.windowInstanceId,
    onUnauthorized:
      remoteConnectionId !== null
        ? remote?.onUnauthorized
        : (source?: UnauthorizedSource) =>
            notifyWebUnauthorized(source ?? "codeg"),
    onConfigurationChanged: remote?.onConfigurationChanged,
  })
}
export const listConversations: BackendApi["listConversations"] = (...args) =>
  getDefaultBackendApi().listConversations(...args)
export const getConversation: BackendApi["getConversation"] = (...args) =>
  getDefaultBackendApi().getConversation(...args)
export const listFolders: BackendApi["listFolders"] = (...args) =>
  getDefaultBackendApi().listFolders(...args)
export const getStats: BackendApi["getStats"] = (...args) =>
  getDefaultBackendApi().getStats(...args)
export const getSidebarData: BackendApi["getSidebarData"] = (...args) =>
  getDefaultBackendApi().getSidebarData(...args)
export const acpConnect: BackendApi["acpConnect"] = (...args) =>
  getDefaultBackendApi().acpConnect(...args)
export const acpPrompt: BackendApi["acpPrompt"] = (...args) =>
  getDefaultBackendApi().acpPrompt(...args)
export const acpSetMode: BackendApi["acpSetMode"] = (...args) =>
  getDefaultBackendApi().acpSetMode(...args)
export const acpSetConfigOption: BackendApi["acpSetConfigOption"] = (...args) =>
  getDefaultBackendApi().acpSetConfigOption(...args)
export const acpGoalControl: BackendApi["acpGoalControl"] = (...args) =>
  getDefaultBackendApi().acpGoalControl(...args)
export const acpCancel: BackendApi["acpCancel"] = (...args) =>
  getDefaultBackendApi().acpCancel(...args)
export const acpFork: BackendApi["acpFork"] = (...args) =>
  getDefaultBackendApi().acpFork(...args)
export const acpStopAsyncTask: BackendApi["acpStopAsyncTask"] = (...args) =>
  getDefaultBackendApi().acpStopAsyncTask(...args)
export const acpRespondPermission: BackendApi["acpRespondPermission"] = (
  ...args
) => getDefaultBackendApi().acpRespondPermission(...args)
export const acpAnswerQuestion: BackendApi["acpAnswerQuestion"] = (...args) =>
  getDefaultBackendApi().acpAnswerQuestion(...args)
export const acpAnswerPlanApproval: BackendApi["acpAnswerPlanApproval"] = (
  ...args
) => getDefaultBackendApi().acpAnswerPlanApproval(...args)
export function acpDisconnect(connectionId: string): Promise<void>
export function acpDisconnect(
  connectionId: string,
  onlyIfIdle: true
): Promise<boolean>
export function acpDisconnect(
  connectionId: string,
  onlyIfIdle?: true
): Promise<void | boolean> {
  return onlyIfIdle
    ? getDefaultBackendApi().acpDisconnect(connectionId, true)
    : getDefaultBackendApi().acpDisconnect(connectionId)
}
export const acpTouchConnection: BackendApi["acpTouchConnection"] = (...args) =>
  getDefaultBackendApi().acpTouchConnection(...args)
export const acpListConnections: BackendApi["acpListConnections"] = (...args) =>
  getDefaultBackendApi().acpListConnections(...args)
export const acpGetSessionSnapshot: BackendApi["acpGetSessionSnapshot"] = (
  ...args
) => getDefaultBackendApi().acpGetSessionSnapshot(...args)
export const acpGetSessionSnapshotByConversation: BackendApi["acpGetSessionSnapshotByConversation"] =
  (...args) =>
    getDefaultBackendApi().acpGetSessionSnapshotByConversation(...args)
export const acpFindConnectionForConversation: BackendApi["acpFindConnectionForConversation"] =
  (...args) => getDefaultBackendApi().acpFindConnectionForConversation(...args)
export const acpListAgents: BackendApi["acpListAgents"] = (...args) =>
  getDefaultBackendApi().acpListAgents(...args)
export const acpGetAgentStatus: BackendApi["acpGetAgentStatus"] = (...args) =>
  getDefaultBackendApi().acpGetAgentStatus(...args)
export const acpEnvDiagnostics: BackendApi["acpEnvDiagnostics"] = (...args) =>
  getDefaultBackendApi().acpEnvDiagnostics(...args)
export const acpClearBinaryCache: BackendApi["acpClearBinaryCache"] = (
  ...args
) => getDefaultBackendApi().acpClearBinaryCache(...args)
export const acpDownloadAgentBinary: BackendApi["acpDownloadAgentBinary"] = (
  ...args
) => getDefaultBackendApi().acpDownloadAgentBinary(...args)
export const acpInstallUvTool: BackendApi["acpInstallUvTool"] = (...args) =>
  getDefaultBackendApi().acpInstallUvTool(...args)
export const acpDetectAgentLocalVersion: BackendApi["acpDetectAgentLocalVersion"] =
  (...args) => getDefaultBackendApi().acpDetectAgentLocalVersion(...args)
export const acpFetchAgentLatestRelease: BackendApi["acpFetchAgentLatestRelease"] =
  (...args) => getDefaultBackendApi().acpFetchAgentLatestRelease(...args)
export const acpPrepareNpxAgent: BackendApi["acpPrepareNpxAgent"] = (...args) =>
  getDefaultBackendApi().acpPrepareNpxAgent(...args)
export const acpUninstallAgent: BackendApi["acpUninstallAgent"] = (...args) =>
  getDefaultBackendApi().acpUninstallAgent(...args)
export const acpUpdateAgentPreferences: BackendApi["acpUpdateAgentPreferences"] =
  (...args) => getDefaultBackendApi().acpUpdateAgentPreferences(...args)
export const acpUpdateAgentEnv: BackendApi["acpUpdateAgentEnv"] = (...args) =>
  getDefaultBackendApi().acpUpdateAgentEnv(...args)
export const acpUpdateAgentConfig: BackendApi["acpUpdateAgentConfig"] = (
  ...args
) => getDefaultBackendApi().acpUpdateAgentConfig(...args)
export const acpQoderAuthStatus: BackendApi["acpQoderAuthStatus"] = (...args) =>
  getDefaultBackendApi().acpQoderAuthStatus(...args)
export const acpCursorAuthStatus: BackendApi["acpCursorAuthStatus"] = (
  ...args
) => getDefaultBackendApi().acpCursorAuthStatus(...args)
export const acpCursorListModels: BackendApi["acpCursorListModels"] = (
  ...args
) => getDefaultBackendApi().acpCursorListModels(...args)
export const acpUpdateHermesConfig: BackendApi["acpUpdateHermesConfig"] = (
  ...args
) => getDefaultBackendApi().acpUpdateHermesConfig(...args)
export const acpUpdateKimiCodeConfig: BackendApi["acpUpdateKimiCodeConfig"] = (
  ...args
) => getDefaultBackendApi().acpUpdateKimiCodeConfig(...args)
export const acpUpdatePiConfig: BackendApi["acpUpdatePiConfig"] = (...args) =>
  getDefaultBackendApi().acpUpdatePiConfig(...args)
export const loadPiConfig: BackendApi["loadPiConfig"] = (...args) =>
  getDefaultBackendApi().loadPiConfig(...args)
export const listPiModelCapabilities: BackendApi["listPiModelCapabilities"] = (
  ...args
) => getDefaultBackendApi().listPiModelCapabilities(...args)
export const loadDeepSeekModelCatalog: BackendApi["loadDeepSeekModelCatalog"] =
  (...args) => getDefaultBackendApi().loadDeepSeekModelCatalog(...args)
export const updateDeepSeekModelCatalog: BackendApi["updateDeepSeekModelCatalog"] =
  (...args) => getDefaultBackendApi().updateDeepSeekModelCatalog(...args)
export const acpValidatePiCommand: BackendApi["acpValidatePiCommand"] = (
  ...args
) => getDefaultBackendApi().acpValidatePiCommand(...args)
export const acpAntigravityLoginStart: BackendApi["acpAntigravityLoginStart"] =
  (...args) => getDefaultBackendApi().acpAntigravityLoginStart(...args)
export const acpAntigravityLoginFinish: BackendApi["acpAntigravityLoginFinish"] =
  (...args) => getDefaultBackendApi().acpAntigravityLoginFinish(...args)
export const acpAntigravityLoginCancel: BackendApi["acpAntigravityLoginCancel"] =
  (...args) => getDefaultBackendApi().acpAntigravityLoginCancel(...args)
export const acpAntigravitySignOut: BackendApi["acpAntigravitySignOut"] = (
  ...args
) => getDefaultBackendApi().acpAntigravitySignOut(...args)
export const acpPiProjectTrustState: BackendApi["acpPiProjectTrustState"] = (
  ...args
) => getDefaultBackendApi().acpPiProjectTrustState(...args)
export const acpPiSetProjectTrust: BackendApi["acpPiSetProjectTrust"] = (
  ...args
) => getDefaultBackendApi().acpPiSetProjectTrust(...args)
export const acpPiAcknowledgeProjectTrust: BackendApi["acpPiAcknowledgeProjectTrust"] =
  (...args) => getDefaultBackendApi().acpPiAcknowledgeProjectTrust(...args)
export const acpPiListTrustEntries: BackendApi["acpPiListTrustEntries"] = (
  ...args
) => getDefaultBackendApi().acpPiListTrustEntries(...args)
export const acpInstallPiBinary: BackendApi["acpInstallPiBinary"] = (...args) =>
  getDefaultBackendApi().acpInstallPiBinary(...args)
export const acpUninstallPiBinary: BackendApi["acpUninstallPiBinary"] = (
  ...args
) => getDefaultBackendApi().acpUninstallPiBinary(...args)
export const acpOpenHermesSetupTerminal: BackendApi["acpOpenHermesSetupTerminal"] =
  (...args) => getDefaultBackendApi().acpOpenHermesSetupTerminal(...args)
export const acpRevealHermesHome: BackendApi["acpRevealHermesHome"] = (
  ...args
) => getDefaultBackendApi().acpRevealHermesHome(...args)
export const acpReorderAgents: BackendApi["acpReorderAgents"] = (...args) =>
  getDefaultBackendApi().acpReorderAgents(...args)
export const acpListCustomAgents: BackendApi["acpListCustomAgents"] = (
  ...args
) => getDefaultBackendApi().acpListCustomAgents(...args)
export const acpSaveCustomAgent: BackendApi["acpSaveCustomAgent"] = (...args) =>
  getDefaultBackendApi().acpSaveCustomAgent(...args)
export const acpPatchCustomAgent: BackendApi["acpPatchCustomAgent"] = (
  ...args
) => getDefaultBackendApi().acpPatchCustomAgent(...args)
export const acpDeleteCustomAgent: BackendApi["acpDeleteCustomAgent"] = (
  ...args
) => getDefaultBackendApi().acpDeleteCustomAgent(...args)
export const acpFetchRegistryCatalog: BackendApi["acpFetchRegistryCatalog"] = (
  ...args
) => getDefaultBackendApi().acpFetchRegistryCatalog(...args)
export const acpAddRegistryAgent: BackendApi["acpAddRegistryAgent"] = (
  ...args
) => getDefaultBackendApi().acpAddRegistryAgent(...args)
export const acpCurrentPlatform: BackendApi["acpCurrentPlatform"] = (...args) =>
  getDefaultBackendApi().acpCurrentPlatform(...args)
export const codexRequestDeviceCode: BackendApi["codexRequestDeviceCode"] = (
  ...args
) => getDefaultBackendApi().codexRequestDeviceCode(...args)
export const codexPollDeviceCode: BackendApi["codexPollDeviceCode"] = (
  ...args
) => getDefaultBackendApi().codexPollDeviceCode(...args)
export const acpPreflight: BackendApi["acpPreflight"] = (...args) =>
  getDefaultBackendApi().acpPreflight(...args)
export const opencodeListPlugins: BackendApi["opencodeListPlugins"] = (
  ...args
) => getDefaultBackendApi().opencodeListPlugins(...args)
export const opencodeProviderCatalog: BackendApi["opencodeProviderCatalog"] = (
  ...args
) => getDefaultBackendApi().opencodeProviderCatalog(...args)
export const codexBundledCatalog: BackendApi["codexBundledCatalog"] = (
  ...args
) => getDefaultBackendApi().codexBundledCatalog(...args)
export const acpListAgentSkills: BackendApi["acpListAgentSkills"] = (...args) =>
  getDefaultBackendApi().acpListAgentSkills(...args)
export const acpReadAgentSkill: BackendApi["acpReadAgentSkill"] = (...args) =>
  getDefaultBackendApi().acpReadAgentSkill(...args)
export const acpSaveAgentSkill: BackendApi["acpSaveAgentSkill"] = (...args) =>
  getDefaultBackendApi().acpSaveAgentSkill(...args)
export const acpDeleteAgentSkill: BackendApi["acpDeleteAgentSkill"] = (
  ...args
) => getDefaultBackendApi().acpDeleteAgentSkill(...args)
export const expertsList: BackendApi["expertsList"] = (...args) =>
  getDefaultBackendApi().expertsList(...args)
export const expertsListAllInstallStatuses: BackendApi["expertsListAllInstallStatuses"] =
  (...args) => getDefaultBackendApi().expertsListAllInstallStatuses(...args)
export const expertsApplyLinks: BackendApi["expertsApplyLinks"] = (...args) =>
  getDefaultBackendApi().expertsApplyLinks(...args)
export const expertsReadContent: BackendApi["expertsReadContent"] = (...args) =>
  getDefaultBackendApi().expertsReadContent(...args)
export const expertsOpenCentralDir: BackendApi["expertsOpenCentralDir"] = (
  ...args
) => getDefaultBackendApi().expertsOpenCentralDir(...args)
export const scienceList: BackendApi["scienceList"] = (...args) =>
  getDefaultBackendApi().scienceList(...args)
export const scienceListAllInstallStatuses: BackendApi["scienceListAllInstallStatuses"] =
  (...args) => getDefaultBackendApi().scienceListAllInstallStatuses(...args)
export const scienceApplyLinks: BackendApi["scienceApplyLinks"] = (...args) =>
  getDefaultBackendApi().scienceApplyLinks(...args)
export const scienceReadContent: BackendApi["scienceReadContent"] = (...args) =>
  getDefaultBackendApi().scienceReadContent(...args)
export const customList: BackendApi["customList"] = (...args) =>
  getDefaultBackendApi().customList(...args)
export const customListAllInstallStatuses: BackendApi["customListAllInstallStatuses"] =
  (...args) => getDefaultBackendApi().customListAllInstallStatuses(...args)
export const customApplyLinks: BackendApi["customApplyLinks"] = (...args) =>
  getDefaultBackendApi().customApplyLinks(...args)
export const customReadSkill: BackendApi["customReadSkill"] = (...args) =>
  getDefaultBackendApi().customReadSkill(...args)
export const customCreateSkill: BackendApi["customCreateSkill"] = (...args) =>
  getDefaultBackendApi().customCreateSkill(...args)
export const customSaveSkill: BackendApi["customSaveSkill"] = (...args) =>
  getDefaultBackendApi().customSaveSkill(...args)
export const customDuplicateSkill: BackendApi["customDuplicateSkill"] = (
  ...args
) => getDefaultBackendApi().customDuplicateSkill(...args)
export const customImportSkill: BackendApi["customImportSkill"] = (...args) =>
  getDefaultBackendApi().customImportSkill(...args)
export const customImportFromAgent: BackendApi["customImportFromAgent"] = (
  ...args
) => getDefaultBackendApi().customImportFromAgent(...args)
export const customDeleteSkills: BackendApi["customDeleteSkills"] = (...args) =>
  getDefaultBackendApi().customDeleteSkills(...args)
export const officecliDetect: BackendApi["officecliDetect"] = (...args) =>
  getDefaultBackendApi().officecliDetect(...args)
export const officecliInstall: BackendApi["officecliInstall"] = (...args) =>
  getDefaultBackendApi().officecliInstall(...args)
export const officecliUninstall: BackendApi["officecliUninstall"] = (...args) =>
  getDefaultBackendApi().officecliUninstall(...args)
export const officecliListSkills: BackendApi["officecliListSkills"] = (
  ...args
) => getDefaultBackendApi().officecliListSkills(...args)
export const officecliSyncSkills: BackendApi["officecliSyncSkills"] = (
  ...args
) => getDefaultBackendApi().officecliSyncSkills(...args)
export const officecliSkillListAllInstallStatuses: BackendApi["officecliSkillListAllInstallStatuses"] =
  (...args) =>
    getDefaultBackendApi().officecliSkillListAllInstallStatuses(...args)
export const officecliSkillApplyLinks: BackendApi["officecliSkillApplyLinks"] =
  (...args) => getDefaultBackendApi().officecliSkillApplyLinks(...args)
export const officecliSkillReadContent: BackendApi["officecliSkillReadContent"] =
  (...args) => getDefaultBackendApi().officecliSkillReadContent(...args)
export const officecliRenderHtml: BackendApi["officecliRenderHtml"] = (
  ...args
) => getDefaultBackendApi().officecliRenderHtml(...args)
export const startOfficeWatch: BackendApi["startOfficeWatch"] = (...args) =>
  getDefaultBackendApi().startOfficeWatch(...args)
export const stopOfficeWatch: BackendApi["stopOfficeWatch"] = (...args) =>
  getDefaultBackendApi().stopOfficeWatch(...args)
export const getSystemProxySettings: BackendApi["getSystemProxySettings"] = (
  ...args
) => getDefaultBackendApi().getSystemProxySettings(...args)
export const updateSystemProxySettings: BackendApi["updateSystemProxySettings"] =
  (...args) => getDefaultBackendApi().updateSystemProxySettings(...args)
export const getSystemLanguageSettings: BackendApi["getSystemLanguageSettings"] =
  (...args) => getDefaultBackendApi().getSystemLanguageSettings(...args)
export const updateSystemLanguageSettings: BackendApi["updateSystemLanguageSettings"] =
  (...args) => getDefaultBackendApi().updateSystemLanguageSettings(...args)
export const getSystemTerminalSettings: BackendApi["getSystemTerminalSettings"] =
  (...args) => getDefaultBackendApi().getSystemTerminalSettings(...args)
export const updateSystemTerminalSettings: BackendApi["updateSystemTerminalSettings"] =
  (...args) => getDefaultBackendApi().updateSystemTerminalSettings(...args)
export const getAvailableTerminalShells: BackendApi["getAvailableTerminalShells"] =
  (...args) => getDefaultBackendApi().getAvailableTerminalShells(...args)
export const probeTerminalShellPath: BackendApi["probeTerminalShellPath"] = (
  ...args
) => getDefaultBackendApi().probeTerminalShellPath(...args)
export const getSystemRenderingSettings: BackendApi["getSystemRenderingSettings"] =
  (...args) => getDefaultBackendApi().getSystemRenderingSettings(...args)
export const updateSystemRenderingSettings: BackendApi["updateSystemRenderingSettings"] =
  (...args) => getDefaultBackendApi().updateSystemRenderingSettings(...args)
export const getSystemAutostartSettings: BackendApi["getSystemAutostartSettings"] =
  (...args) => getDefaultBackendApi().getSystemAutostartSettings(...args)
export const updateSystemAutostartSettings: BackendApi["updateSystemAutostartSettings"] =
  (...args) => getDefaultBackendApi().updateSystemAutostartSettings(...args)
export const getSystemCloseBehaviorSettings: BackendApi["getSystemCloseBehaviorSettings"] =
  (...args) => getDefaultBackendApi().getSystemCloseBehaviorSettings(...args)
export const updateSystemCloseBehaviorSettings: BackendApi["updateSystemCloseBehaviorSettings"] =
  (...args) => getDefaultBackendApi().updateSystemCloseBehaviorSettings(...args)
export const resolveCloseRequest: BackendApi["resolveCloseRequest"] = (
  ...args
) => getDefaultBackendApi().resolveCloseRequest(...args)
export const listenCloseRequest: BackendApi["listenCloseRequest"] = (...args) =>
  getDefaultBackendApi().listenCloseRequest(...args)
export const getLogSettings: BackendApi["getLogSettings"] = (...args) =>
  getDefaultBackendApi().getLogSettings(...args)
export const setLogSettings: BackendApi["setLogSettings"] = (...args) =>
  getDefaultBackendApi().setLogSettings(...args)
export const getRecentLogs: BackendApi["getRecentLogs"] = (...args) =>
  getDefaultBackendApi().getRecentLogs(...args)
export const listLogFiles: BackendApi["listLogFiles"] = (...args) =>
  getDefaultBackendApi().listLogFiles(...args)
export const openLogsDir: BackendApi["openLogsDir"] = (...args) =>
  getDefaultBackendApi().openLogsDir(...args)
export const readLogFile: BackendApi["readLogFile"] = (...args) =>
  getDefaultBackendApi().readLogFile(...args)
export const subscribeLogAppended: BackendApi["subscribeLogAppended"] = (
  ...args
) => getDefaultBackendApi().subscribeLogAppended(...args)
export const subscribeLogSettingsChanged: BackendApi["subscribeLogSettingsChanged"] =
  (...args) => getDefaultBackendApi().subscribeLogSettingsChanged(...args)
export const detectGit: BackendApi["detectGit"] = (...args) =>
  getDefaultBackendApi().detectGit(...args)
export const testGitPath: BackendApi["testGitPath"] = (...args) =>
  getDefaultBackendApi().testGitPath(...args)
export const getGitSettings: BackendApi["getGitSettings"] = (...args) =>
  getDefaultBackendApi().getGitSettings(...args)
export const updateGitSettings: BackendApi["updateGitSettings"] = (...args) =>
  getDefaultBackendApi().updateGitSettings(...args)
export const getGitHubAccounts: BackendApi["getGitHubAccounts"] = (...args) =>
  getDefaultBackendApi().getGitHubAccounts(...args)
export const validateGitHubToken: BackendApi["validateGitHubToken"] = (
  ...args
) => getDefaultBackendApi().validateGitHubToken(...args)
export const validateGitLabToken: BackendApi["validateGitLabToken"] = (
  ...args
) => getDefaultBackendApi().validateGitLabToken(...args)
export const validateGiteaToken: BackendApi["validateGiteaToken"] = (...args) =>
  getDefaultBackendApi().validateGiteaToken(...args)
export const updateGitHubAccounts: BackendApi["updateGitHubAccounts"] = (
  ...args
) => getDefaultBackendApi().updateGitHubAccounts(...args)
export const saveAccountToken: BackendApi["saveAccountToken"] = (...args) =>
  getDefaultBackendApi().saveAccountToken(...args)
export const getAccountToken: BackendApi["getAccountToken"] = (...args) =>
  getDefaultBackendApi().getAccountToken(...args)
export const deleteAccountToken: BackendApi["deleteAccountToken"] = (...args) =>
  getDefaultBackendApi().deleteAccountToken(...args)
export const mcpScanLocal: BackendApi["mcpScanLocal"] = (...args) =>
  getDefaultBackendApi().mcpScanLocal(...args)
export const mcpListMarketplaces: BackendApi["mcpListMarketplaces"] = (
  ...args
) => getDefaultBackendApi().mcpListMarketplaces(...args)
export const mcpSearchMarketplace: BackendApi["mcpSearchMarketplace"] = (
  ...args
) => getDefaultBackendApi().mcpSearchMarketplace(...args)
export const mcpGetMarketplaceServerDetail: BackendApi["mcpGetMarketplaceServerDetail"] =
  (...args) => getDefaultBackendApi().mcpGetMarketplaceServerDetail(...args)
export const mcpInstallFromMarketplace: BackendApi["mcpInstallFromMarketplace"] =
  (...args) => getDefaultBackendApi().mcpInstallFromMarketplace(...args)
export const mcpUpsertLocalServer: BackendApi["mcpUpsertLocalServer"] = (
  ...args
) => getDefaultBackendApi().mcpUpsertLocalServer(...args)
export const mcpSetServerApps: BackendApi["mcpSetServerApps"] = (...args) =>
  getDefaultBackendApi().mcpSetServerApps(...args)
export const mcpRemoveServer: BackendApi["mcpRemoveServer"] = (...args) =>
  getDefaultBackendApi().mcpRemoveServer(...args)
export const loadFolderHistory: BackendApi["loadFolderHistory"] = (...args) =>
  getDefaultBackendApi().loadFolderHistory(...args)
export const listRepositoryProjectIdentities: BackendApi["listRepositoryProjectIdentities"] =
  (...args) => getDefaultBackendApi().listRepositoryProjectIdentities(...args)
export const getFolder: BackendApi["getFolder"] = (...args) =>
  getDefaultBackendApi().getFolder(...args)
export const listAllConversations: BackendApi["listAllConversations"] = (
  ...args
) => getDefaultBackendApi().listAllConversations(...args)
export const listChildConversations: BackendApi["listChildConversations"] = (
  ...args
) => getDefaultBackendApi().listChildConversations(...args)
export const listOpenedTabs: BackendApi["listOpenedTabs"] = (...args) =>
  getDefaultBackendApi().listOpenedTabs(...args)
export const saveOpenedTabs: BackendApi["saveOpenedTabs"] = (...args) =>
  getDefaultBackendApi().saveOpenedTabs(...args)
export const listOpenFolderDetails: BackendApi["listOpenFolderDetails"] = (
  ...args
) => getDefaultBackendApi().listOpenFolderDetails(...args)
export const listAllFolderDetails: BackendApi["listAllFolderDetails"] = (
  ...args
) => getDefaultBackendApi().listAllFolderDetails(...args)
export const openFolderById: BackendApi["openFolderById"] = (...args) =>
  getDefaultBackendApi().openFolderById(...args)
export const removeFolderFromWorkspace: BackendApi["removeFolderFromWorkspace"] =
  (...args) => getDefaultBackendApi().removeFolderFromWorkspace(...args)
export const listFolderGroups: BackendApi["listFolderGroups"] = (...args) =>
  getDefaultBackendApi().listFolderGroups(...args)
export const createFolderGroup: BackendApi["createFolderGroup"] = (...args) =>
  getDefaultBackendApi().createFolderGroup(...args)
export const updateFolderGroup: BackendApi["updateFolderGroup"] = (...args) =>
  getDefaultBackendApi().updateFolderGroup(...args)
export const deleteFolderGroup: BackendApi["deleteFolderGroup"] = (...args) =>
  getDefaultBackendApi().deleteFolderGroup(...args)
export const applySidebarLayout: BackendApi["applySidebarLayout"] = (...args) =>
  getDefaultBackendApi().applySidebarLayout(...args)
export const setFolderGroup: BackendApi["setFolderGroup"] = (...args) =>
  getDefaultBackendApi().setFolderGroup(...args)
export const listConversationTags: BackendApi["listConversationTags"] = (
  ...args
) => getDefaultBackendApi().listConversationTags(...args)
export const createConversationTag: BackendApi["createConversationTag"] = (
  ...args
) => getDefaultBackendApi().createConversationTag(...args)
export const updateConversationTag: BackendApi["updateConversationTag"] = (
  ...args
) => getDefaultBackendApi().updateConversationTag(...args)
export const deleteConversationTag: BackendApi["deleteConversationTag"] = (
  ...args
) => getDefaultBackendApi().deleteConversationTag(...args)
export const reorderConversationTags: BackendApi["reorderConversationTags"] = (
  ...args
) => getDefaultBackendApi().reorderConversationTags(...args)
export const getConversationBranchTag: BackendApi["getConversationBranchTag"] =
  (...args) => getDefaultBackendApi().getConversationBranchTag(...args)
export const updateConversationBranchTag: BackendApi["updateConversationBranchTag"] =
  (...args) => getDefaultBackendApi().updateConversationBranchTag(...args)
export const updateConversationTags: BackendApi["updateConversationTags"] = (
  ...args
) => getDefaultBackendApi().updateConversationTags(...args)
export const updateFolderColor: BackendApi["updateFolderColor"] = (...args) =>
  getDefaultBackendApi().updateFolderColor(...args)
export const updateFolderAlias: BackendApi["updateFolderAlias"] = (...args) =>
  getDefaultBackendApi().updateFolderAlias(...args)
export const updateFolderDefaultAgent: BackendApi["updateFolderDefaultAgent"] =
  (...args) => getDefaultBackendApi().updateFolderDefaultAgent(...args)
export const importLocalConversations: BackendApi["importLocalConversations"] =
  (...args) => getDefaultBackendApi().importLocalConversations(...args)
export const scanImportableSessions: BackendApi["scanImportableSessions"] = (
  ...args
) => getDefaultBackendApi().scanImportableSessions(...args)
export const importSelectedSessions: BackendApi["importSelectedSessions"] = (
  ...args
) => getDefaultBackendApi().importSelectedSessions(...args)
export const getFolderConversation: BackendApi["getFolderConversation"] = (
  ...args
) => getDefaultBackendApi().getFolderConversation(...args)
export const getFolderConversationTurns: BackendApi["getFolderConversationTurns"] =
  (...args) => getDefaultBackendApi().getFolderConversationTurns(...args)
export const removeFolderFromHistory: BackendApi["removeFolderFromHistory"] = (
  ...args
) => getDefaultBackendApi().removeFolderFromHistory(...args)
export const createFolderDirectory: BackendApi["createFolderDirectory"] = (
  ...args
) => getDefaultBackendApi().createFolderDirectory(...args)
export const cloneRepository: BackendApi["cloneRepository"] = (...args) =>
  getDefaultBackendApi().cloneRepository(...args)
export const getGitBranch: BackendApi["getGitBranch"] = (...args) =>
  getDefaultBackendApi().getGitBranch(...args)
export const getGitHead: BackendApi["getGitHead"] = (...args) =>
  getDefaultBackendApi().getGitHead(...args)
export const gitInit: BackendApi["gitInit"] = (...args) =>
  getDefaultBackendApi().gitInit(...args)
export const gitPull: BackendApi["gitPull"] = (...args) =>
  getDefaultBackendApi().gitPull(...args)
export const gitStartPullMerge: BackendApi["gitStartPullMerge"] = (...args) =>
  getDefaultBackendApi().gitStartPullMerge(...args)
export const gitHasMergeHead: BackendApi["gitHasMergeHead"] = (...args) =>
  getDefaultBackendApi().gitHasMergeHead(...args)
export const gitFetch: BackendApi["gitFetch"] = (...args) =>
  getDefaultBackendApi().gitFetch(...args)
export const gitUpdateBranch: BackendApi["gitUpdateBranch"] = (...args) =>
  getDefaultBackendApi().gitUpdateBranch(...args)
export const gitPushInfo: BackendApi["gitPushInfo"] = (...args) =>
  getDefaultBackendApi().gitPushInfo(...args)
export const gitPush: BackendApi["gitPush"] = (...args) =>
  getDefaultBackendApi().gitPush(...args)
export const gitNewBranch: BackendApi["gitNewBranch"] = (...args) =>
  getDefaultBackendApi().gitNewBranch(...args)
export const gitWorktreeAdd: BackendApi["gitWorktreeAdd"] = (...args) =>
  getDefaultBackendApi().gitWorktreeAdd(...args)
export const gitCheckout: BackendApi["gitCheckout"] = (...args) =>
  getDefaultBackendApi().gitCheckout(...args)
export const gitListBranches: BackendApi["gitListBranches"] = (...args) =>
  getDefaultBackendApi().gitListBranches(...args)
export const gitListAllBranches: BackendApi["gitListAllBranches"] = (...args) =>
  getDefaultBackendApi().gitListAllBranches(...args)
export const gitMerge: BackendApi["gitMerge"] = (...args) =>
  getDefaultBackendApi().gitMerge(...args)
export const gitRebase: BackendApi["gitRebase"] = (...args) =>
  getDefaultBackendApi().gitRebase(...args)
export const gitDeleteBranch: BackendApi["gitDeleteBranch"] = (...args) =>
  getDefaultBackendApi().gitDeleteBranch(...args)
export const gitRemoveWorktree: BackendApi["gitRemoveWorktree"] = (...args) =>
  getDefaultBackendApi().gitRemoveWorktree(...args)
export const gitDeleteRemoteBranch: BackendApi["gitDeleteRemoteBranch"] = (
  ...args
) => getDefaultBackendApi().gitDeleteRemoteBranch(...args)
export const gitListConflicts: BackendApi["gitListConflicts"] = (...args) =>
  getDefaultBackendApi().gitListConflicts(...args)
export const gitConflictFileVersions: BackendApi["gitConflictFileVersions"] = (
  ...args
) => getDefaultBackendApi().gitConflictFileVersions(...args)
export const gitResolveConflict: BackendApi["gitResolveConflict"] = (...args) =>
  getDefaultBackendApi().gitResolveConflict(...args)
export const gitAbortOperation: BackendApi["gitAbortOperation"] = (...args) =>
  getDefaultBackendApi().gitAbortOperation(...args)
export const gitContinueOperation: BackendApi["gitContinueOperation"] = (
  ...args
) => getDefaultBackendApi().gitContinueOperation(...args)
export const openMergeWindow: BackendApi["openMergeWindow"] = (...args) =>
  getDefaultBackendApi().openMergeWindow(...args)
export const openStashWindow: BackendApi["openStashWindow"] = (...args) =>
  getDefaultBackendApi().openStashWindow(...args)
export const openPushWindow: BackendApi["openPushWindow"] = (...args) =>
  getDefaultBackendApi().openPushWindow(...args)
export const gitStashPush: BackendApi["gitStashPush"] = (...args) =>
  getDefaultBackendApi().gitStashPush(...args)
export const gitStashPop: BackendApi["gitStashPop"] = (...args) =>
  getDefaultBackendApi().gitStashPop(...args)
export const gitStashList: BackendApi["gitStashList"] = (...args) =>
  getDefaultBackendApi().gitStashList(...args)
export const gitStashApply: BackendApi["gitStashApply"] = (...args) =>
  getDefaultBackendApi().gitStashApply(...args)
export const gitStashDrop: BackendApi["gitStashDrop"] = (...args) =>
  getDefaultBackendApi().gitStashDrop(...args)
export const gitStashClear: BackendApi["gitStashClear"] = (...args) =>
  getDefaultBackendApi().gitStashClear(...args)
export const gitStashShow: BackendApi["gitStashShow"] = (...args) =>
  getDefaultBackendApi().gitStashShow(...args)
export const gitListRemotes: BackendApi["gitListRemotes"] = (...args) =>
  getDefaultBackendApi().gitListRemotes(...args)
export const gitFetchRemote: BackendApi["gitFetchRemote"] = (...args) =>
  getDefaultBackendApi().gitFetchRemote(...args)
export const gitAddRemote: BackendApi["gitAddRemote"] = (...args) =>
  getDefaultBackendApi().gitAddRemote(...args)
export const gitRemoveRemote: BackendApi["gitRemoveRemote"] = (...args) =>
  getDefaultBackendApi().gitRemoveRemote(...args)
export const gitSetRemoteUrl: BackendApi["gitSetRemoteUrl"] = (...args) =>
  getDefaultBackendApi().gitSetRemoteUrl(...args)
export const gitStatus: BackendApi["gitStatus"] = (...args) =>
  getDefaultBackendApi().gitStatus(...args)
export const gitDiff: BackendApi["gitDiff"] = (...args) =>
  getDefaultBackendApi().gitDiff(...args)
export const gitDiffWithBranch: BackendApi["gitDiffWithBranch"] = (...args) =>
  getDefaultBackendApi().gitDiffWithBranch(...args)
export const gitShowDiff: BackendApi["gitShowDiff"] = (...args) =>
  getDefaultBackendApi().gitShowDiff(...args)
export const gitShowFile: BackendApi["gitShowFile"] = (...args) =>
  getDefaultBackendApi().gitShowFile(...args)
export const gitShowFileBase64: BackendApi["gitShowFileBase64"] = (...args) =>
  getDefaultBackendApi().gitShowFileBase64(...args)
export const gitIsTracked: BackendApi["gitIsTracked"] = (...args) =>
  getDefaultBackendApi().gitIsTracked(...args)
export const gitCommit: BackendApi["gitCommit"] = (...args) =>
  getDefaultBackendApi().gitCommit(...args)
export const gitRollbackFile: BackendApi["gitRollbackFile"] = (...args) =>
  getDefaultBackendApi().gitRollbackFile(...args)
export const gitAddFiles: BackendApi["gitAddFiles"] = (...args) =>
  getDefaultBackendApi().gitAddFiles(...args)
export const listFolderLinks: BackendApi["listFolderLinks"] = (...args) =>
  getDefaultBackendApi().listFolderLinks(...args)
export const previewFolderLinks: BackendApi["previewFolderLinks"] = (...args) =>
  getDefaultBackendApi().previewFolderLinks(...args)
export const createFolderLinks: BackendApi["createFolderLinks"] = (...args) =>
  getDefaultBackendApi().createFolderLinks(...args)
export const renameFolderLink: BackendApi["renameFolderLink"] = (...args) =>
  getDefaultBackendApi().renameFolderLink(...args)
export const repairFolderLink: BackendApi["repairFolderLink"] = (...args) =>
  getDefaultBackendApi().repairFolderLink(...args)
export const removeFolderLink: BackendApi["removeFolderLink"] = (...args) =>
  getDefaultBackendApi().removeFolderLink(...args)
export const canvasListBoards: BackendApi["canvasListBoards"] = (...args) =>
  getDefaultBackendApi().canvasListBoards(...args)
export const canvasCreateBoard: BackendApi["canvasCreateBoard"] = (...args) =>
  getDefaultBackendApi().canvasCreateBoard(...args)
export const canvasUpdateBoard: BackendApi["canvasUpdateBoard"] = (...args) =>
  getDefaultBackendApi().canvasUpdateBoard(...args)
export const canvasDeleteBoard: BackendApi["canvasDeleteBoard"] = (...args) =>
  getDefaultBackendApi().canvasDeleteBoard(...args)
export const canvasListNodes: BackendApi["canvasListNodes"] = (...args) =>
  getDefaultBackendApi().canvasListNodes(...args)
export const canvasCreateNode: BackendApi["canvasCreateNode"] = (...args) =>
  getDefaultBackendApi().canvasCreateNode(...args)
export const canvasGroupIntoRegion: BackendApi["canvasGroupIntoRegion"] = (
  ...args
) => getDefaultBackendApi().canvasGroupIntoRegion(...args)
export const canvasUpdateNode: BackendApi["canvasUpdateNode"] = (...args) =>
  getDefaultBackendApi().canvasUpdateNode(...args)
export const canvasMoveNodes: BackendApi["canvasMoveNodes"] = (...args) =>
  getDefaultBackendApi().canvasMoveNodes(...args)
export const canvasDetachMember: BackendApi["canvasDetachMember"] = (...args) =>
  getDefaultBackendApi().canvasDetachMember(...args)
export const canvasDeleteNode: BackendApi["canvasDeleteNode"] = (...args) =>
  getDefaultBackendApi().canvasDeleteNode(...args)
export const canvasDeleteNodes: BackendApi["canvasDeleteNodes"] = (...args) =>
  getDefaultBackendApi().canvasDeleteNodes(...args)
export const openFolder: BackendApi["openFolder"] = (...args) =>
  getDefaultBackendApi().openFolder(...args)
export const openInCode: BackendApi["openInCode"] = (...args) =>
  getDefaultBackendApi().openInCode(...args)
export const openWorktreeFolder: BackendApi["openWorktreeFolder"] = (...args) =>
  getDefaultBackendApi().openWorktreeFolder(...args)
export const resolveWorktreeFolder: BackendApi["resolveWorktreeFolder"] = (
  ...args
) => getDefaultBackendApi().resolveWorktreeFolder(...args)
export const openCommitWindow: BackendApi["openCommitWindow"] = (...args) =>
  getDefaultBackendApi().openCommitWindow(...args)
export const openSettingsWindow: BackendApi["openSettingsWindow"] = (...args) =>
  getDefaultBackendApi().openSettingsWindow(...args)
export const openImportSessionsWindow: BackendApi["openImportSessionsWindow"] =
  (...args) => getDefaultBackendApi().openImportSessionsWindow(...args)
export const openProjectBootWindow: BackendApi["openProjectBootWindow"] = (
  ...args
) => getDefaultBackendApi().openProjectBootWindow(...args)
export const openFolderInWorkspace: BackendApi["openFolderInWorkspace"] = (
  ...args
) => getDefaultBackendApi().openFolderInWorkspace(...args)
export const detectPackageManager: BackendApi["detectPackageManager"] = (
  ...args
) => getDefaultBackendApi().detectPackageManager(...args)
export const createShadcnProject: BackendApi["createShadcnProject"] = (
  ...args
) => getDefaultBackendApi().createShadcnProject(...args)
export const detectHyperframesSkills: BackendApi["detectHyperframesSkills"] = (
  ...args
) => getDefaultBackendApi().detectHyperframesSkills(...args)
export const installHyperframesSkills: BackendApi["installHyperframesSkills"] =
  (...args) => getDefaultBackendApi().installHyperframesSkills(...args)
export const createHyperframesProject: BackendApi["createHyperframesProject"] =
  (...args) => getDefaultBackendApi().createHyperframesProject(...args)
export const createConversation: BackendApi["createConversation"] = (...args) =>
  getDefaultBackendApi().createConversation(...args)
export const createAskConversation: BackendApi["createAskConversation"] = (
  ...args
) => getDefaultBackendApi().createAskConversation(...args)
export const listAskConversations: BackendApi["listAskConversations"] = (
  ...args
) => getDefaultBackendApi().listAskConversations(...args)
export const listCheckConversations: BackendApi["listCheckConversations"] = (
  ...args
) => getDefaultBackendApi().listCheckConversations(...args)
export const detachAskConversation: BackendApi["detachAskConversation"] = (
  ...args
) => getDefaultBackendApi().detachAskConversation(...args)
export const createChatConversation: BackendApi["createChatConversation"] = (
  ...args
) => getDefaultBackendApi().createChatConversation(...args)
export const createChatDir: BackendApi["createChatDir"] = (...args) =>
  getDefaultBackendApi().createChatDir(...args)
export const updateConversationStatus: BackendApi["updateConversationStatus"] =
  (...args) => getDefaultBackendApi().updateConversationStatus(...args)
export const updateConversationTitle: BackendApi["updateConversationTitle"] = (
  ...args
) => getDefaultBackendApi().updateConversationTitle(...args)
export const updateConversationPinned: BackendApi["updateConversationPinned"] =
  (...args) => getDefaultBackendApi().updateConversationPinned(...args)
export const getInboxSummary: BackendApi["getInboxSummary"] = (...args) =>
  getDefaultBackendApi().getInboxSummary(...args)
export const markConversationRead: BackendApi["markConversationRead"] = (
  ...args
) => getDefaultBackendApi().markConversationRead(...args)
export const deleteConversation: BackendApi["deleteConversation"] = (...args) =>
  getDefaultBackendApi().deleteConversation(...args)
export const listFolderCommands: BackendApi["listFolderCommands"] = (...args) =>
  getDefaultBackendApi().listFolderCommands(...args)
export const createFolderCommand: BackendApi["createFolderCommand"] = (
  ...args
) => getDefaultBackendApi().createFolderCommand(...args)
export const updateFolderCommand: BackendApi["updateFolderCommand"] = (
  ...args
) => getDefaultBackendApi().updateFolderCommand(...args)
export const deleteFolderCommand: BackendApi["deleteFolderCommand"] = (
  ...args
) => getDefaultBackendApi().deleteFolderCommand(...args)
export const reorderFolderCommands: BackendApi["reorderFolderCommands"] = (
  ...args
) => getDefaultBackendApi().reorderFolderCommands(...args)
export const bootstrapFolderCommandsFromPackageJson: BackendApi["bootstrapFolderCommandsFromPackageJson"] =
  (...args) =>
    getDefaultBackendApi().bootstrapFolderCommandsFromPackageJson(...args)
export const quickMessagesList: BackendApi["quickMessagesList"] = (...args) =>
  getDefaultBackendApi().quickMessagesList(...args)
export const quickMessagesCreate: BackendApi["quickMessagesCreate"] = (
  ...args
) => getDefaultBackendApi().quickMessagesCreate(...args)
export const quickMessagesUpdate: BackendApi["quickMessagesUpdate"] = (
  ...args
) => getDefaultBackendApi().quickMessagesUpdate(...args)
export const quickMessagesDelete: BackendApi["quickMessagesDelete"] = (
  ...args
) => getDefaultBackendApi().quickMessagesDelete(...args)
export const quickMessagesReorder: BackendApi["quickMessagesReorder"] = (
  ...args
) => getDefaultBackendApi().quickMessagesReorder(...args)
export const tokenUsageReport: BackendApi["tokenUsageReport"] = (...args) =>
  getDefaultBackendApi().tokenUsageReport(...args)
export const tokenUsageFacets: BackendApi["tokenUsageFacets"] = (...args) =>
  getDefaultBackendApi().tokenUsageFacets(...args)
export const tokenUsageStatus: BackendApi["tokenUsageStatus"] = (...args) =>
  getDefaultBackendApi().tokenUsageStatus(...args)
export const tokenUsageSync: BackendApi["tokenUsageSync"] = (...args) =>
  getDefaultBackendApi().tokenUsageSync(...args)
export const automationList: BackendApi["automationList"] = (...args) =>
  getDefaultBackendApi().automationList(...args)
export const automationGet: BackendApi["automationGet"] = (...args) =>
  getDefaultBackendApi().automationGet(...args)
export const automationRuns: BackendApi["automationRuns"] = (...args) =>
  getDefaultBackendApi().automationRuns(...args)
export const automationCreate: BackendApi["automationCreate"] = (...args) =>
  getDefaultBackendApi().automationCreate(...args)
export const automationUpdate: BackendApi["automationUpdate"] = (...args) =>
  getDefaultBackendApi().automationUpdate(...args)
export const automationSetEnabled: BackendApi["automationSetEnabled"] = (
  ...args
) => getDefaultBackendApi().automationSetEnabled(...args)
export const automationDelete: BackendApi["automationDelete"] = (...args) =>
  getDefaultBackendApi().automationDelete(...args)
export const automationMarkSeen: BackendApi["automationMarkSeen"] = (...args) =>
  getDefaultBackendApi().automationMarkSeen(...args)
export const automationComputeNextRun: BackendApi["automationComputeNextRun"] =
  (...args) => getDefaultBackendApi().automationComputeNextRun(...args)
export const automationRunNow: BackendApi["automationRunNow"] = (...args) =>
  getDefaultBackendApi().automationRunNow(...args)
export const automationCancelRun: BackendApi["automationCancelRun"] = (
  ...args
) => getDefaultBackendApi().automationCancelRun(...args)
export const workTaskList: BackendApi["workTaskList"] = (...args) =>
  getDefaultBackendApi().workTaskList(...args)
export const workTaskGet: BackendApi["workTaskGet"] = (...args) =>
  getDefaultBackendApi().workTaskGet(...args)
export const workTaskEvents: BackendApi["workTaskEvents"] = (...args) =>
  getDefaultBackendApi().workTaskEvents(...args)
export const workTaskCreate: BackendApi["workTaskCreate"] = (...args) =>
  getDefaultBackendApi().workTaskCreate(...args)
export const workTaskUpdate: BackendApi["workTaskUpdate"] = (...args) =>
  getDefaultBackendApi().workTaskUpdate(...args)
export const workTaskReorder: BackendApi["workTaskReorder"] = (...args) =>
  getDefaultBackendApi().workTaskReorder(...args)
export const workTaskDelete: BackendApi["workTaskDelete"] = (...args) =>
  getDefaultBackendApi().workTaskDelete(...args)
export const workTaskStart: BackendApi["workTaskStart"] = (...args) =>
  getDefaultBackendApi().workTaskStart(...args)
export const workTaskRetry: BackendApi["workTaskRetry"] = (...args) =>
  getDefaultBackendApi().workTaskRetry(...args)
export const workTaskRequeue: BackendApi["workTaskRequeue"] = (...args) =>
  getDefaultBackendApi().workTaskRequeue(...args)
export const workTaskSchedule: BackendApi["workTaskSchedule"] = (...args) =>
  getDefaultBackendApi().workTaskSchedule(...args)
export const workTaskReturn: BackendApi["workTaskReturn"] = (...args) =>
  getDefaultBackendApi().workTaskReturn(...args)
export const workTaskCancel: BackendApi["workTaskCancel"] = (...args) =>
  getDefaultBackendApi().workTaskCancel(...args)
export const workTaskMerge: BackendApi["workTaskMerge"] = (...args) =>
  getDefaultBackendApi().workTaskMerge(...args)
export const workTaskDeliverPr: BackendApi["workTaskDeliverPr"] = (...args) =>
  getDefaultBackendApi().workTaskDeliverPr(...args)
export const workTaskMergeUnqueue: BackendApi["workTaskMergeUnqueue"] = (
  ...args
) => getDefaultBackendApi().workTaskMergeUnqueue(...args)
export const workTaskComplete: BackendApi["workTaskComplete"] = (...args) =>
  getDefaultBackendApi().workTaskComplete(...args)
export const workTaskArchive: BackendApi["workTaskArchive"] = (...args) =>
  getDefaultBackendApi().workTaskArchive(...args)
export const workTaskCleanup: BackendApi["workTaskCleanup"] = (...args) =>
  getDefaultBackendApi().workTaskCleanup(...args)
export const workTaskDiff: BackendApi["workTaskDiff"] = (...args) =>
  getDefaultBackendApi().workTaskDiff(...args)
export const workTaskChangedFiles: BackendApi["workTaskChangedFiles"] = (
  ...args
) => getDefaultBackendApi().workTaskChangedFiles(...args)
export const workTaskSettingsEffective: BackendApi["workTaskSettingsEffective"] =
  (...args) => getDefaultBackendApi().workTaskSettingsEffective(...args)
export const workTaskSettingsGet: BackendApi["workTaskSettingsGet"] = (
  ...args
) => getDefaultBackendApi().workTaskSettingsGet(...args)
export const workTaskSettingsGetOwn: BackendApi["workTaskSettingsGetOwn"] = (
  ...args
) => getDefaultBackendApi().workTaskSettingsGetOwn(...args)
export const workTaskSettingsSet: BackendApi["workTaskSettingsSet"] = (
  ...args
) => getDefaultBackendApi().workTaskSettingsSet(...args)
export const workTaskSettingsDelete: BackendApi["workTaskSettingsDelete"] = (
  ...args
) => getDefaultBackendApi().workTaskSettingsDelete(...args)
export const workTaskTemplateList: BackendApi["workTaskTemplateList"] = (
  ...args
) => getDefaultBackendApi().workTaskTemplateList(...args)
export const workTaskTemplateSave: BackendApi["workTaskTemplateSave"] = (
  ...args
) => getDefaultBackendApi().workTaskTemplateSave(...args)
export const workTaskTemplateDelete: BackendApi["workTaskTemplateDelete"] = (
  ...args
) => getDefaultBackendApi().workTaskTemplateDelete(...args)
export const getHomeDirectory: BackendApi["getHomeDirectory"] = (...args) =>
  getDefaultBackendApi().getHomeDirectory(...args)
export const listDirectoryEntries: BackendApi["listDirectoryEntries"] = (
  ...args
) => getDefaultBackendApi().listDirectoryEntries(...args)
export const createDirectory: BackendApi["createDirectory"] = (...args) =>
  getDefaultBackendApi().createDirectory(...args)
export const listDirectoryWithFiles: BackendApi["listDirectoryWithFiles"] = (
  ...args
) => getDefaultBackendApi().listDirectoryWithFiles(...args)
export const uploadAttachment: BackendApi["uploadAttachment"] = (...args) =>
  getDefaultBackendApi().uploadAttachment(...args)
export const uploadLocalPathToRemote: BackendApi["uploadLocalPathToRemote"] = (
  ...args
) => getDefaultBackendApi().uploadLocalPathToRemote(...args)
export const isWorkspaceFileApiAvailable: BackendApi["isWorkspaceFileApiAvailable"] =
  (...args) => getDefaultBackendApi().isWorkspaceFileApiAvailable(...args)
export const uploadWorkspaceFile: BackendApi["uploadWorkspaceFile"] = (
  ...args
) => getDefaultBackendApi().uploadWorkspaceFile(...args)
export const uploadWorkspaceLocalPathsToRemote: BackendApi["uploadWorkspaceLocalPathsToRemote"] =
  (...args) => getDefaultBackendApi().uploadWorkspaceLocalPathsToRemote(...args)
export const listenWorkspaceTransferProgress: BackendApi["listenWorkspaceTransferProgress"] =
  (...args) => getDefaultBackendApi().listenWorkspaceTransferProgress(...args)
export const cancelWorkspaceTransfer: BackendApi["cancelWorkspaceTransfer"] = (
  ...args
) => getDefaultBackendApi().cancelWorkspaceTransfer(...args)
export const downloadWorkspaceFile: BackendApi["downloadWorkspaceFile"] = (
  ...args
) => getDefaultBackendApi().downloadWorkspaceFile(...args)
export const downloadWorkspaceDir: BackendApi["downloadWorkspaceDir"] = (
  ...args
) => getDefaultBackendApi().downloadWorkspaceDir(...args)
export const getFileTree: BackendApi["getFileTree"] = (...args) =>
  getDefaultBackendApi().getFileTree(...args)
export const listWorkspaceFiles: BackendApi["listWorkspaceFiles"] = (...args) =>
  getDefaultBackendApi().listWorkspaceFiles(...args)
export const startWorkspaceStateStream: BackendApi["startWorkspaceStateStream"] =
  (...args) => getDefaultBackendApi().startWorkspaceStateStream(...args)
export const stopWorkspaceStateStream: BackendApi["stopWorkspaceStateStream"] =
  (...args) => getDefaultBackendApi().stopWorkspaceStateStream(...args)
export const getWorkspaceSnapshot: BackendApi["getWorkspaceSnapshot"] = (
  ...args
) => getDefaultBackendApi().getWorkspaceSnapshot(...args)
export const readFileBase64: BackendApi["readFileBase64"] = (...args) =>
  getDefaultBackendApi().readFileBase64(...args)
export const readWorkspaceFileBase64: BackendApi["readWorkspaceFileBase64"] = (
  ...args
) => getDefaultBackendApi().readWorkspaceFileBase64(...args)
export const readFilePreview: BackendApi["readFilePreview"] = (...args) =>
  getDefaultBackendApi().readFilePreview(...args)
export const readFileForEdit: BackendApi["readFileForEdit"] = (...args) =>
  getDefaultBackendApi().readFileForEdit(...args)
export const saveFileContent: BackendApi["saveFileContent"] = (...args) =>
  getDefaultBackendApi().saveFileContent(...args)
export const saveFileCopy: BackendApi["saveFileCopy"] = (...args) =>
  getDefaultBackendApi().saveFileCopy(...args)
export const renameFileTreeEntry: BackendApi["renameFileTreeEntry"] = (
  ...args
) => getDefaultBackendApi().renameFileTreeEntry(...args)
export const moveFileTreeEntry: BackendApi["moveFileTreeEntry"] = (...args) =>
  getDefaultBackendApi().moveFileTreeEntry(...args)
export const deleteFileTreeEntry: BackendApi["deleteFileTreeEntry"] = (
  ...args
) => getDefaultBackendApi().deleteFileTreeEntry(...args)
export const createFileTreeEntry: BackendApi["createFileTreeEntry"] = (
  ...args
) => getDefaultBackendApi().createFileTreeEntry(...args)
export const gitLog: BackendApi["gitLog"] = (...args) =>
  getDefaultBackendApi().gitLog(...args)
export const gitCurrentUser: BackendApi["gitCurrentUser"] = (...args) =>
  getDefaultBackendApi().gitCurrentUser(...args)
export const gitCommitFiles: BackendApi["gitCommitFiles"] = (...args) =>
  getDefaultBackendApi().gitCommitFiles(...args)
export const gitSearchAuthors: BackendApi["gitSearchAuthors"] = (...args) =>
  getDefaultBackendApi().gitSearchAuthors(...args)
export const gitCommitBranches: BackendApi["gitCommitBranches"] = (...args) =>
  getDefaultBackendApi().gitCommitBranches(...args)
export const gitReset: BackendApi["gitReset"] = (...args) =>
  getDefaultBackendApi().gitReset(...args)
export const terminalSpawn: BackendApi["terminalSpawn"] = (...args) =>
  getDefaultBackendApi().terminalSpawn(...args)
export const terminalWrite: BackendApi["terminalWrite"] = (...args) =>
  getDefaultBackendApi().terminalWrite(...args)
export const terminalResize: BackendApi["terminalResize"] = (...args) =>
  getDefaultBackendApi().terminalResize(...args)
export const terminalSnapshot: BackendApi["terminalSnapshot"] = (...args) =>
  getDefaultBackendApi().terminalSnapshot(...args)
export const terminalKill: BackendApi["terminalKill"] = (...args) =>
  getDefaultBackendApi().terminalKill(...args)
export const terminalStop: BackendApi["terminalStop"] = (...args) =>
  getDefaultBackendApi().terminalStop(...args)
export const terminalList: BackendApi["terminalList"] = (...args) =>
  getDefaultBackendApi().terminalList(...args)
export const startWebServer: BackendApi["startWebServer"] = (...args) =>
  getDefaultBackendApi().startWebServer(...args)
export const stopWebServer: BackendApi["stopWebServer"] = (...args) =>
  getDefaultBackendApi().stopWebServer(...args)
export const getWebServerStatus: BackendApi["getWebServerStatus"] = (...args) =>
  getDefaultBackendApi().getWebServerStatus(...args)
export const getWebServiceConfig: BackendApi["getWebServiceConfig"] = (
  ...args
) => getDefaultBackendApi().getWebServiceConfig(...args)
export const updateWebServiceConfig: BackendApi["updateWebServiceConfig"] = (
  ...args
) => getDefaultBackendApi().updateWebServiceConfig(...args)
export const probeWebServicePort: BackendApi["probeWebServicePort"] = (
  ...args
) => getDefaultBackendApi().probeWebServicePort(...args)
export const listChatChannels: BackendApi["listChatChannels"] = (...args) =>
  getDefaultBackendApi().listChatChannels(...args)
export const createChatChannel: BackendApi["createChatChannel"] = (...args) =>
  getDefaultBackendApi().createChatChannel(...args)
export const updateChatChannel: BackendApi["updateChatChannel"] = (...args) =>
  getDefaultBackendApi().updateChatChannel(...args)
export const deleteChatChannel: BackendApi["deleteChatChannel"] = (...args) =>
  getDefaultBackendApi().deleteChatChannel(...args)
export const saveChatChannelToken: BackendApi["saveChatChannelToken"] = (
  ...args
) => getDefaultBackendApi().saveChatChannelToken(...args)
export const getChatChannelHasToken: BackendApi["getChatChannelHasToken"] = (
  ...args
) => getDefaultBackendApi().getChatChannelHasToken(...args)
export const deleteChatChannelToken: BackendApi["deleteChatChannelToken"] = (
  ...args
) => getDefaultBackendApi().deleteChatChannelToken(...args)
export const connectChatChannel: BackendApi["connectChatChannel"] = (...args) =>
  getDefaultBackendApi().connectChatChannel(...args)
export const disconnectChatChannel: BackendApi["disconnectChatChannel"] = (
  ...args
) => getDefaultBackendApi().disconnectChatChannel(...args)
export const testChatChannel: BackendApi["testChatChannel"] = (...args) =>
  getDefaultBackendApi().testChatChannel(...args)
export const getChatChannelStatus: BackendApi["getChatChannelStatus"] = (
  ...args
) => getDefaultBackendApi().getChatChannelStatus(...args)
export const listChatChannelMessages: BackendApi["listChatChannelMessages"] = (
  ...args
) => getDefaultBackendApi().listChatChannelMessages(...args)
export const getChatCommandPrefix: BackendApi["getChatCommandPrefix"] = (
  ...args
) => getDefaultBackendApi().getChatCommandPrefix(...args)
export const setChatCommandPrefix: BackendApi["setChatCommandPrefix"] = (
  ...args
) => getDefaultBackendApi().setChatCommandPrefix(...args)
export const getChatEventFilter: BackendApi["getChatEventFilter"] = (...args) =>
  getDefaultBackendApi().getChatEventFilter(...args)
export const setChatEventFilter: BackendApi["setChatEventFilter"] = (...args) =>
  getDefaultBackendApi().setChatEventFilter(...args)
export const getChatEventWebhooks: BackendApi["getChatEventWebhooks"] = (
  ...args
) => getDefaultBackendApi().getChatEventWebhooks(...args)
export const setChatEventWebhooks: BackendApi["setChatEventWebhooks"] = (
  ...args
) => getDefaultBackendApi().setChatEventWebhooks(...args)
export const getChatMessageLanguage: BackendApi["getChatMessageLanguage"] = (
  ...args
) => getDefaultBackendApi().getChatMessageLanguage(...args)
export const setChatMessageLanguage: BackendApi["setChatMessageLanguage"] = (
  ...args
) => getDefaultBackendApi().setChatMessageLanguage(...args)
export const weixinGetQrcode: BackendApi["weixinGetQrcode"] = (...args) =>
  getDefaultBackendApi().weixinGetQrcode(...args)
export const weixinCheckQrcode: BackendApi["weixinCheckQrcode"] = (...args) =>
  getDefaultBackendApi().weixinCheckQrcode(...args)
export const listModelProviders: BackendApi["listModelProviders"] = (...args) =>
  getDefaultBackendApi().listModelProviders(...args)
export const createModelProvider: BackendApi["createModelProvider"] = (
  ...args
) => getDefaultBackendApi().createModelProvider(...args)
export const updateModelProvider: BackendApi["updateModelProvider"] = (
  ...args
) => getDefaultBackendApi().updateModelProvider(...args)
export const deleteModelProvider: BackendApi["deleteModelProvider"] = (
  ...args
) => getDefaultBackendApi().deleteModelProvider(...args)
export const getSrnInstanceAccount: BackendApi["getSrnInstanceAccount"] = (
  ...args
) => getDefaultBackendApi().getSrnInstanceAccount(...args)
export const checkSrnInstanceOnline: BackendApi["checkSrnInstanceOnline"] = (
  ...args
) => getDefaultBackendApi().checkSrnInstanceOnline(...args)
export const srnAccountSummary: BackendApi["srnAccountSummary"] = (...args) =>
  getDefaultBackendApi().srnAccountSummary(...args)
export const cancelSrnInstanceSignIn: BackendApi["cancelSrnInstanceSignIn"] = (
  ...args
) => getDefaultBackendApi().cancelSrnInstanceSignIn(...args)
export const signOutSrnInstance: BackendApi["signOutSrnInstance"] = (...args) =>
  getDefaultBackendApi().signOutSrnInstance(...args)
export const signInSrnInstanceOnDesktop: BackendApi["signInSrnInstanceOnDesktop"] =
  (...args) => getDefaultBackendApi().signInSrnInstanceOnDesktop(...args)
export const reopenSrnInstanceSignIn: BackendApi["reopenSrnInstanceSignIn"] = (
  ...args
) => getDefaultBackendApi().reopenSrnInstanceSignIn(...args)
export const beginSrnInstanceLogin: BackendApi["beginSrnInstanceLogin"] = (
  ...args
) => getDefaultBackendApi().beginSrnInstanceLogin(...args)
export const completeSrnInstanceLogin: BackendApi["completeSrnInstanceLogin"] =
  (...args) => getDefaultBackendApi().completeSrnInstanceLogin(...args)
export const getDelegationSettings: BackendApi["getDelegationSettings"] = (
  ...args
) => getDefaultBackendApi().getDelegationSettings(...args)
export const setDelegationSettings: BackendApi["setDelegationSettings"] = (
  ...args
) => getDefaultBackendApi().setDelegationSettings(...args)
export const getCodegMcpServiceStatus: BackendApi["getCodegMcpServiceStatus"] =
  (...args) => getDefaultBackendApi().getCodegMcpServiceStatus(...args)
export const startCodegMcpService: BackendApi["startCodegMcpService"] = (
  ...args
) => getDefaultBackendApi().startCodegMcpService(...args)
export const setCodegMcpToolGroup: BackendApi["setCodegMcpToolGroup"] = (
  ...args
) => getDefaultBackendApi().setCodegMcpToolGroup(...args)
export const generativeUiSkillInfo: BackendApi["generativeUiSkillInfo"] = (
  ...args
) => getDefaultBackendApi().generativeUiSkillInfo(...args)
export const generativeUiListAllInstallStatuses: BackendApi["generativeUiListAllInstallStatuses"] =
  (...args) =>
    getDefaultBackendApi().generativeUiListAllInstallStatuses(...args)
export const generativeUiApplyLinks: BackendApi["generativeUiApplyLinks"] = (
  ...args
) => getDefaultBackendApi().generativeUiApplyLinks(...args)
export const generativeUiReadContent: BackendApi["generativeUiReadContent"] = (
  ...args
) => getDefaultBackendApi().generativeUiReadContent(...args)
export const getFeedbackSettings: BackendApi["getFeedbackSettings"] = (
  ...args
) => getDefaultBackendApi().getFeedbackSettings(...args)
export const setFeedbackSettings: BackendApi["setFeedbackSettings"] = (
  ...args
) => getDefaultBackendApi().setFeedbackSettings(...args)
export const submitSessionFeedback: BackendApi["submitSessionFeedback"] = (
  ...args
) => getDefaultBackendApi().submitSessionFeedback(...args)
export const getQuestionSettings: BackendApi["getQuestionSettings"] = (
  ...args
) => getDefaultBackendApi().getQuestionSettings(...args)
export const setQuestionSettings: BackendApi["setQuestionSettings"] = (
  ...args
) => getDefaultBackendApi().setQuestionSettings(...args)
export const getSessionInfoSettings: BackendApi["getSessionInfoSettings"] = (
  ...args
) => getDefaultBackendApi().getSessionInfoSettings(...args)
export const setSessionInfoSettings: BackendApi["setSessionInfoSettings"] = (
  ...args
) => getDefaultBackendApi().setSessionInfoSettings(...args)
export const getBrowserToolsSettings: BackendApi["getBrowserToolsSettings"] = (
  ...args
) => getDefaultBackendApi().getBrowserToolsSettings(...args)
export const setBrowserToolsSettings: BackendApi["setBrowserToolsSettings"] = (
  ...args
) => getDefaultBackendApi().setBrowserToolsSettings(...args)
export const getChatAuthoringSettings: BackendApi["getChatAuthoringSettings"] =
  (...args) => getDefaultBackendApi().getChatAuthoringSettings(...args)
export const setChatAuthoringSettings: BackendApi["setChatAuthoringSettings"] =
  (...args) => getDefaultBackendApi().setChatAuthoringSettings(...args)
export const describeAgentOptions: BackendApi["describeAgentOptions"] = (
  ...args
) => getDefaultBackendApi().describeAgentOptions(...args)
export const listenBackupProgress: BackendApi["listenBackupProgress"] = (
  ...args
) => getDefaultBackendApi().listenBackupProgress(...args)
export const cancelBackup: BackendApi["cancelBackup"] = (...args) =>
  getDefaultBackendApi().cancelBackup(...args)
export const exportBackupDesktop: BackendApi["exportBackupDesktop"] = (
  ...args
) => getDefaultBackendApi().exportBackupDesktop(...args)
export const exportBackupWeb: BackendApi["exportBackupWeb"] = (...args) =>
  getDefaultBackendApi().exportBackupWeb(...args)
export const uploadBackupWeb: BackendApi["uploadBackupWeb"] = (...args) =>
  getDefaultBackendApi().uploadBackupWeb(...args)
export const prepareBackupSourceDesktop: BackendApi["prepareBackupSourceDesktop"] =
  (...args) => getDefaultBackendApi().prepareBackupSourceDesktop(...args)
export const prepareBackupSourceWeb: BackendApi["prepareBackupSourceWeb"] = (
  ...args
) => getDefaultBackendApi().prepareBackupSourceWeb(...args)
export const releaseBackupSource: BackendApi["releaseBackupSource"] = (
  ...args
) => getDefaultBackendApi().releaseBackupSource(...args)
export const stageRestoreDesktop: BackendApi["stageRestoreDesktop"] = (
  ...args
) => getDefaultBackendApi().stageRestoreDesktop(...args)
export const stageRestoreWeb: BackendApi["stageRestoreWeb"] = (...args) =>
  getDefaultBackendApi().stageRestoreWeb(...args)
export const scanExternalConflicts: BackendApi["scanExternalConflicts"] = (
  ...args
) => getDefaultBackendApi().scanExternalConflicts(...args)
export const backupActiveAgents: BackendApi["backupActiveAgents"] = (...args) =>
  getDefaultBackendApi().backupActiveAgents(...args)
export const listSafetySnapshots: BackendApi["listSafetySnapshots"] = (
  ...args
) => getDefaultBackendApi().listSafetySnapshots(...args)
export const rollbackToSnapshot: BackendApi["rollbackToSnapshot"] = (...args) =>
  getDefaultBackendApi().rollbackToSnapshot(...args)
export const discardPendingRestore: BackendApi["discardPendingRestore"] = (
  ...args
) => getDefaultBackendApi().discardPendingRestore(...args)
export const folderForgeRemote: BackendApi["folderForgeRemote"] = async (
  ...args
) => getDefaultBackendApi().folderForgeRemote(...args)
export const forgeListIssues: BackendApi["forgeListIssues"] = (...args) =>
  getDefaultBackendApi().forgeListIssues(...args)
export const forgeTabCount: BackendApi["forgeTabCount"] = (...args) =>
  getDefaultBackendApi().forgeTabCount(...args)
export const forgeListLabels: BackendApi["forgeListLabels"] = (...args) =>
  getDefaultBackendApi().forgeListLabels(...args)
export const forgeListComments: BackendApi["forgeListComments"] = (...args) =>
  getDefaultBackendApi().forgeListComments(...args)
export const forgeCreateComment: BackendApi["forgeCreateComment"] = (...args) =>
  getDefaultBackendApi().forgeCreateComment(...args)
export const forgeSetItemState: BackendApi["forgeSetItemState"] = (...args) =>
  getDefaultBackendApi().forgeSetItemState(...args)
export const forgeCreateIssue: BackendApi["forgeCreateIssue"] = (...args) =>
  getDefaultBackendApi().forgeCreateIssue(...args)
export const forgeChangeDetail: BackendApi["forgeChangeDetail"] = (...args) =>
  getDefaultBackendApi().forgeChangeDetail(...args)
export const forgeChangeFiles: BackendApi["forgeChangeFiles"] = (...args) =>
  getDefaultBackendApi().forgeChangeFiles(...args)
export const forgeIdentity: BackendApi["forgeIdentity"] = (...args) =>
  getDefaultBackendApi().forgeIdentity(...args)
export const forgeMergeOptions: BackendApi["forgeMergeOptions"] = (...args) =>
  getDefaultBackendApi().forgeMergeOptions(...args)
export const forgeMergeChange: BackendApi["forgeMergeChange"] = (...args) =>
  getDefaultBackendApi().forgeMergeChange(...args)
export const workTaskCreateFromForge: BackendApi["workTaskCreateFromForge"] = (
  ...args
) => getDefaultBackendApi().workTaskCreateFromForge(...args)
export const workTaskLookupBySource: BackendApi["workTaskLookupBySource"] = (
  ...args
) => getDefaultBackendApi().workTaskLookupBySource(...args)
export const forgeSettingsGet: BackendApi["forgeSettingsGet"] = (...args) =>
  getDefaultBackendApi().forgeSettingsGet(...args)
export const forgeSettingsSet: BackendApi["forgeSettingsSet"] = (...args) =>
  getDefaultBackendApi().forgeSettingsSet(...args)
export const acpUpdateSystemAgent: BackendApi["acpUpdateSystemAgent"] = (
  ...args
) => getDefaultBackendApi().acpUpdateSystemAgent(...args)
export const assistantList: BackendApi["assistantList"] = (...args) =>
  getDefaultBackendApi().assistantList(...args)
export const personalAgentGet: BackendApi["personalAgentGet"] = (...args) =>
  getDefaultBackendApi().personalAgentGet(...args)
export const personalAgentSave: BackendApi["personalAgentSave"] = (...args) =>
  getDefaultBackendApi().personalAgentSave(...args)
export const personalAgentTimeline: BackendApi["personalAgentTimeline"] = (
  ...args
) => getDefaultBackendApi().personalAgentTimeline(...args)
export const personalAgentTimelineRows: BackendApi["personalAgentTimelineRows"] =
  (...args) => getDefaultBackendApi().personalAgentTimelineRows(...args)
export const personalAgentTimelineUpdatedSince: BackendApi["personalAgentTimelineUpdatedSince"] =
  (...args) => getDefaultBackendApi().personalAgentTimelineUpdatedSince(...args)
export const personalAgentSend: BackendApi["personalAgentSend"] = (...args) =>
  getDefaultBackendApi().personalAgentSend(...args)
export const personalAgentCardAct: BackendApi["personalAgentCardAct"] = (
  ...args
) => getDefaultBackendApi().personalAgentCardAct(...args)
export const personalAgentCancel: BackendApi["personalAgentCancel"] = (
  ...args
) => getDefaultBackendApi().personalAgentCancel(...args)
export const personalAgentWorkRetry: BackendApi["personalAgentWorkRetry"] = (
  ...args
) => getDefaultBackendApi().personalAgentWorkRetry(...args)
export const personalAgentDispatchHand: BackendApi["personalAgentDispatchHand"] =
  (...args) => getDefaultBackendApi().personalAgentDispatchHand(...args)
export const personalAgentPrMerge: BackendApi["personalAgentPrMerge"] = (
  ...args
) => getDefaultBackendApi().personalAgentPrMerge(...args)
export const personalAgentMessageNudge: BackendApi["personalAgentMessageNudge"] =
  (...args) => getDefaultBackendApi().personalAgentMessageNudge(...args)
export const personalAgentCancelTurn: BackendApi["personalAgentCancelTurn"] = (
  ...args
) => getDefaultBackendApi().personalAgentCancelTurn(...args)
export const personalAgentStopAll: BackendApi["personalAgentStopAll"] = (
  ...args
) => getDefaultBackendApi().personalAgentStopAll(...args)
export const personalAgentSettingsPatch: BackendApi["personalAgentSettingsPatch"] =
  (...args) => getDefaultBackendApi().personalAgentSettingsPatch(...args)
export const personalAgentBots: BackendApi["personalAgentBots"] = (...args) =>
  getDefaultBackendApi().personalAgentBots(...args)
export const personalAgentOutputs: BackendApi["personalAgentOutputs"] = (
  ...args
) => getDefaultBackendApi().personalAgentOutputs(...args)
export const personalAgentOutputRead: BackendApi["personalAgentOutputRead"] = (
  ...args
) => getDefaultBackendApi().personalAgentOutputRead(...args)
export const personalAgentRosterAct: BackendApi["personalAgentRosterAct"] = (
  ...args
) => getDefaultBackendApi().personalAgentRosterAct(...args)
export const personalAgentTurnSteps: BackendApi["personalAgentTurnSteps"] = (
  ...args
) => getDefaultBackendApi().personalAgentTurnSteps(...args)
export const personalAgentItemAct: BackendApi["personalAgentItemAct"] = (
  ...args
) => getDefaultBackendApi().personalAgentItemAct(...args)
export const personalAgentItemUndo: BackendApi["personalAgentItemUndo"] = (
  ...args
) => getDefaultBackendApi().personalAgentItemUndo(...args)
export const personalAgentPresence: BackendApi["personalAgentPresence"] = (
  ...args
) => getDefaultBackendApi().personalAgentPresence(...args)
export const notificationPrefsSync: BackendApi["notificationPrefsSync"] = (
  ...args
) => getDefaultBackendApi().notificationPrefsSync(...args)
export const personalAgentAvatarPng: BackendApi["personalAgentAvatarPng"] = (
  ...args
) => getDefaultBackendApi().personalAgentAvatarPng(...args)
export const personalAgentToday: BackendApi["personalAgentToday"] = (...args) =>
  getDefaultBackendApi().personalAgentToday(...args)
export const personalAgentActivity: BackendApi["personalAgentActivity"] = (
  ...args
) => getDefaultBackendApi().personalAgentActivity(...args)
export const personalAgentActivityDismiss: BackendApi["personalAgentActivityDismiss"] =
  (...args) => getDefaultBackendApi().personalAgentActivityDismiss(...args)
export const personalAgentNoticeIgnore: BackendApi["personalAgentNoticeIgnore"] =
  (...args) => getDefaultBackendApi().personalAgentNoticeIgnore(...args)
export const personalAgentRoutines: BackendApi["personalAgentRoutines"] = (
  ...args
) => getDefaultBackendApi().personalAgentRoutines(...args)
export const personalAgentRoutineRuns: BackendApi["personalAgentRoutineRuns"] =
  (...args) => getDefaultBackendApi().personalAgentRoutineRuns(...args)
export const personalAgentRoutineSave: BackendApi["personalAgentRoutineSave"] =
  (...args) => getDefaultBackendApi().personalAgentRoutineSave(...args)
export const personalAgentRules: BackendApi["personalAgentRules"] = (...args) =>
  getDefaultBackendApi().personalAgentRules(...args)
export const personalAgentRuleReset: BackendApi["personalAgentRuleReset"] = (
  ...args
) => getDefaultBackendApi().personalAgentRuleReset(...args)
export const personalAgentRoutineAct: BackendApi["personalAgentRoutineAct"] = (
  ...args
) => getDefaultBackendApi().personalAgentRoutineAct(...args)
export const personalAgentProfile: BackendApi["personalAgentProfile"] = (
  ...args
) => getDefaultBackendApi().personalAgentProfile(...args)
export const personalAgentProfileUpdate: BackendApi["personalAgentProfileUpdate"] =
  (...args) => getDefaultBackendApi().personalAgentProfileUpdate(...args)
export const personalAgentGrades: BackendApi["personalAgentGrades"] = (
  ...args
) => getDefaultBackendApi().personalAgentGrades(...args)
export const personalAgentHistorySearch: BackendApi["personalAgentHistorySearch"] =
  (...args) => getDefaultBackendApi().personalAgentHistorySearch(...args)
export const personalAgentHistoryStatus: BackendApi["personalAgentHistoryStatus"] =
  (...args) => getDefaultBackendApi().personalAgentHistoryStatus(...args)
export const personalAgentHistoryRebuild: BackendApi["personalAgentHistoryRebuild"] =
  (...args) => getDefaultBackendApi().personalAgentHistoryRebuild(...args)
export const personalAgentDispatchStop: BackendApi["personalAgentDispatchStop"] =
  (...args) => getDefaultBackendApi().personalAgentDispatchStop(...args)
export const personalAgentAskAnswer: BackendApi["personalAgentAskAnswer"] = (
  ...args
) => getDefaultBackendApi().personalAgentAskAnswer(...args)
export const personalAgentConversationTarget: BackendApi["personalAgentConversationTarget"] =
  (...args) => getDefaultBackendApi().personalAgentConversationTarget(...args)
export const personalAgentBotCreate: BackendApi["personalAgentBotCreate"] = (
  ...args
) => getDefaultBackendApi().personalAgentBotCreate(...args)
export const personalAgentBotCopy: BackendApi["personalAgentBotCopy"] = (
  ...args
) => getDefaultBackendApi().personalAgentBotCopy(...args)
export const personalAgentBotImpact: BackendApi["personalAgentBotImpact"] = (
  ...args
) => getDefaultBackendApi().personalAgentBotImpact(...args)
export const personalAgentBotDelete: BackendApi["personalAgentBotDelete"] = (
  ...args
) => getDefaultBackendApi().personalAgentBotDelete(...args)
export const personalAgentChoiceAnswer: BackendApi["personalAgentChoiceAnswer"] =
  (...args) => getDefaultBackendApi().personalAgentChoiceAnswer(...args)
export const personalAgentMeetProjects: BackendApi["personalAgentMeetProjects"] =
  (...args) => getDefaultBackendApi().personalAgentMeetProjects(...args)
export const personalAgentStarter: BackendApi["personalAgentStarter"] = (
  ...args
) => getDefaultBackendApi().personalAgentStarter(...args)
export const personalAgentThread: BackendApi["personalAgentThread"] = (
  ...args
) => getDefaultBackendApi().personalAgentThread(...args)
export const personalAgentCompact: BackendApi["personalAgentCompact"] = (
  ...args
) => getDefaultBackendApi().personalAgentCompact(...args)
export const personalAgentNewSession: BackendApi["personalAgentNewSession"] = (
  ...args
) => getDefaultBackendApi().personalAgentNewSession(...args)
export const personalAgentResumeAutoCompact: BackendApi["personalAgentResumeAutoCompact"] =
  (...args) => getDefaultBackendApi().personalAgentResumeAutoCompact(...args)
export const personalAgentKeepalive: BackendApi["personalAgentKeepalive"] = (
  ...args
) => getDefaultBackendApi().personalAgentKeepalive(...args)
export const personalAgentResend: BackendApi["personalAgentResend"] = (
  ...args
) => getDefaultBackendApi().personalAgentResend(...args)
export const personalAgentMarkSeen: BackendApi["personalAgentMarkSeen"] = (
  ...args
) => getDefaultBackendApi().personalAgentMarkSeen(...args)
export const personalAgentNoticeAct: BackendApi["personalAgentNoticeAct"] = (
  ...args
) => getDefaultBackendApi().personalAgentNoticeAct(...args)
export const personalAgentAnswerQuestion: BackendApi["personalAgentAnswerQuestion"] =
  (...args) => getDefaultBackendApi().personalAgentAnswerQuestion(...args)
export const personalAgentAnswerPlan: BackendApi["personalAgentAnswerPlan"] = (
  ...args
) => getDefaultBackendApi().personalAgentAnswerPlan(...args)
export const personalAgentRespondPermission: BackendApi["personalAgentRespondPermission"] =
  (...args) => getDefaultBackendApi().personalAgentRespondPermission(...args)
export const personalAgentItems: BackendApi["personalAgentItems"] = (...args) =>
  getDefaultBackendApi().personalAgentItems(...args)
export const personalAgentDispatches: BackendApi["personalAgentDispatches"] = (
  ...args
) => getDefaultBackendApi().personalAgentDispatches(...args)
export const personalAgentStats: BackendApi["personalAgentStats"] = (...args) =>
  getDefaultBackendApi().personalAgentStats(...args)
export const personalAgentFiles: BackendApi["personalAgentFiles"] = (...args) =>
  getDefaultBackendApi().personalAgentFiles(...args)
export const personalAgentFileSave: BackendApi["personalAgentFileSave"] = (
  ...args
) => getDefaultBackendApi().personalAgentFileSave(...args)
export const personalAgentFileDelete: BackendApi["personalAgentFileDelete"] = (
  ...args
) => getDefaultBackendApi().personalAgentFileDelete(...args)
export const personalAgentSkillSwitch: BackendApi["personalAgentSkillSwitch"] =
  (...args) => getDefaultBackendApi().personalAgentSkillSwitch(...args)
export const personalAgentCheckMessage: BackendApi["personalAgentCheckMessage"] =
  (...args) => getDefaultBackendApi().personalAgentCheckMessage(...args)
export const personalAgentChecks: BackendApi["personalAgentChecks"] = (
  ...args
) => getDefaultBackendApi().personalAgentChecks(...args)
export const personalAgentSetWorkdir: BackendApi["personalAgentSetWorkdir"] = (
  ...args
) => getDefaultBackendApi().personalAgentSetWorkdir(...args)
export const getFolderConversationOutline: BackendApi["getFolderConversationOutline"] =
  (...args) => getDefaultBackendApi().getFolderConversationOutline(...args)
export const gitGenerateCommitMessage: BackendApi["gitGenerateCommitMessage"] =
  (...args) => getDefaultBackendApi().gitGenerateCommitMessage(...args)
export const gitGenerateCommitMessageCancel: BackendApi["gitGenerateCommitMessageCancel"] =
  (...args) => getDefaultBackendApi().gitGenerateCommitMessageCancel(...args)
export const getCommitMessageSettings: BackendApi["getCommitMessageSettings"] =
  (...args) => getDefaultBackendApi().getCommitMessageSettings(...args)
export const setCommitMessageSettings: BackendApi["setCommitMessageSettings"] =
  (...args) => getDefaultBackendApi().setCommitMessageSettings(...args)
export const deleteCommitMessageSettings: BackendApi["deleteCommitMessageSettings"] =
  (...args) => getDefaultBackendApi().deleteCommitMessageSettings(...args)
export const runLocalCommand: BackendApi["runLocalCommand"] = (...args) =>
  getDefaultBackendApi().runLocalCommand(...args)
export const workTaskDefer: BackendApi["workTaskDefer"] = (...args) =>
  getDefaultBackendApi().workTaskDefer(...args)
export const getCliAccessStatus: BackendApi["getCliAccessStatus"] = (...args) =>
  getDefaultBackendApi().getCliAccessStatus(...args)
export const setCliAccessEnabled: BackendApi["setCliAccessEnabled"] = (
  ...args
) => getDefaultBackendApi().setCliAccessEnabled(...args)
export const getCliToolStatus: BackendApi["getCliToolStatus"] = (...args) =>
  getDefaultBackendApi().getCliToolStatus(...args)
export const installCliTool: BackendApi["installCliTool"] = (...args) =>
  getDefaultBackendApi().installCliTool(...args)
export const forgeAutoStatus: BackendApi["forgeAutoStatus"] = (...args) =>
  getDefaultBackendApi().forgeAutoStatus(...args)
export const forgeAutoScanNow: BackendApi["forgeAutoScanNow"] = (...args) =>
  getDefaultBackendApi().forgeAutoScanNow(...args)
export const renewOfficeWatch: BackendApi["renewOfficeWatch"] = (...args) =>
  getDefaultBackendApi().renewOfficeWatch(...args)
export const listenAttachmentUploadProgress: BackendApi["listenAttachmentUploadProgress"] =
  (...args) => getDefaultBackendApi().listenAttachmentUploadProgress(...args)
export const opencodeListIntegrations: BackendApi["opencodeListIntegrations"] =
  (...args) => getDefaultBackendApi().opencodeListIntegrations(...args)
export const opencodeConnectKey: BackendApi["opencodeConnectKey"] = (...args) =>
  getDefaultBackendApi().opencodeConnectKey(...args)
export const opencodeDisconnectProvider: BackendApi["opencodeDisconnectProvider"] =
  (...args) => getDefaultBackendApi().opencodeDisconnectProvider(...args)
export const codexFetchEndpointCatalog: BackendApi["codexFetchEndpointCatalog"] =
  (...args) => getDefaultBackendApi().codexFetchEndpointCatalog(...args)
export const codexCatalogPlanPreview: BackendApi["codexCatalogPlanPreview"] = (
  ...args
) => getDefaultBackendApi().codexCatalogPlanPreview(...args)
export const codexEndpointCatalogPublished: BackendApi["codexEndpointCatalogPublished"] =
  (...args) => getDefaultBackendApi().codexEndpointCatalogPublished(...args)
export const codexEndpointCatalogCached: BackendApi["codexEndpointCatalogCached"] =
  (...args) => getDefaultBackendApi().codexEndpointCatalogCached(...args)
export const codexEndpointCatalogStatus: BackendApi["codexEndpointCatalogStatus"] =
  (...args) => getDefaultBackendApi().codexEndpointCatalogStatus(...args)
export const codexRefreshEndpointCatalog: BackendApi["codexRefreshEndpointCatalog"] =
  (...args) => getDefaultBackendApi().codexRefreshEndpointCatalog(...args)
export const opencodeAddPlugin: BackendApi["opencodeAddPlugin"] = (...args) =>
  getDefaultBackendApi().opencodeAddPlugin(...args)
export const opencodeRemovePlugin: BackendApi["opencodeRemovePlugin"] = (
  ...args
) => getDefaultBackendApi().opencodeRemovePlugin(...args)
export const acpListAgentRuntimeSkills: BackendApi["acpListAgentRuntimeSkills"] =
  (...args) => getDefaultBackendApi().acpListAgentRuntimeSkills(...args)
export const validateCnbToken: BackendApi["validateCnbToken"] = (...args) =>
  getDefaultBackendApi().validateCnbToken(...args)
export const getChatEventTopLevelOnly: BackendApi["getChatEventTopLevelOnly"] =
  (...args) => getDefaultBackendApi().getChatEventTopLevelOnly(...args)
export const setChatEventTopLevelOnly: BackendApi["setChatEventTopLevelOnly"] =
  (...args) => getDefaultBackendApi().setChatEventTopLevelOnly(...args)
export const acpUpdateClaudeModelPicker: BackendApi["acpUpdateClaudeModelPicker"] =
  (...args) => getDefaultBackendApi().acpUpdateClaudeModelPicker(...args)
export const listProviderModels: BackendApi["listProviderModels"] = (...args) =>
  getDefaultBackendApi().listProviderModels(...args)
export const forgeIssueDetail: BackendApi["forgeIssueDetail"] = (...args) =>
  getDefaultBackendApi().forgeIssueDetail(...args)
export const workTaskCreateFromForgeIssues: BackendApi["workTaskCreateFromForgeIssues"] =
  (...args) => getDefaultBackendApi().workTaskCreateFromForgeIssues(...args)

export const moveConversations: BackendApi["moveConversations"] = (...args) =>
  getDefaultBackendApi().moveConversations(...args)

export const workTaskStopBackgroundWait: BackendApi["workTaskStopBackgroundWait"] =
  (...args) => getDefaultBackendApi().workTaskStopBackgroundWait(...args)

export const workTaskSetWriteback: BackendApi["workTaskSetWriteback"] = (
  ...args
) => getDefaultBackendApi().workTaskSetWriteback(...args)

export const workTaskUncommittedFiles: BackendApi["workTaskUncommittedFiles"] =
  (...args) => getDefaultBackendApi().workTaskUncommittedFiles(...args)

export const prepareWorkspaceFileSearch: BackendApi["prepareWorkspaceFileSearch"] =
  (...args) => getDefaultBackendApi().prepareWorkspaceFileSearch(...args)

export const searchWorkspaceFiles: BackendApi["searchWorkspaceFiles"] = (
  ...args
) => getDefaultBackendApi().searchWorkspaceFiles(...args)

export const forgeReadImage: BackendApi["forgeReadImage"] = (...args) =>
  getDefaultBackendApi().forgeReadImage(...args)

export const forgeCheckSummaries: BackendApi["forgeCheckSummaries"] = (
  ...args
) => getDefaultBackendApi().forgeCheckSummaries(...args)

export const forgeApproveWorkflows: BackendApi["forgeApproveWorkflows"] = (
  ...args
) => getDefaultBackendApi().forgeApproveWorkflows(...args)

export const acpSetComposerMode: BackendApi["acpSetComposerMode"] = (...args) =>
  getDefaultBackendApi().acpSetComposerMode(...args)
export const loadDeepSeekProviderRoutes: BackendApi["loadDeepSeekProviderRoutes"] =
  (...args) => getDefaultBackendApi().loadDeepSeekProviderRoutes(...args)
export const updateDeepSeekProviderRoutes: BackendApi["updateDeepSeekProviderRoutes"] =
  (...args) => getDefaultBackendApi().updateDeepSeekProviderRoutes(...args)

export const acpPromptOutcome: BackendApi["acpPromptOutcome"] = (...args) =>
  getDefaultBackendApi().acpPromptOutcome(...args)
export const acpRespondPermissionSettlement: BackendApi["acpRespondPermissionSettlement"] =
  (...args) => getDefaultBackendApi().acpRespondPermissionSettlement(...args)
export const acpCursorTrustWorkspace: BackendApi["acpCursorTrustWorkspace"] = (
  ...args
) => getDefaultBackendApi().acpCursorTrustWorkspace(...args)
export const personalAgentRespondPermissionSettlement: BackendApi["personalAgentRespondPermissionSettlement"] =
  (...args) =>
    getDefaultBackendApi().personalAgentRespondPermissionSettlement(...args)
export const usageLimitsSnapshot: BackendApi["usageLimitsSnapshot"] = (
  ...args
) => getDefaultBackendApi().usageLimitsSnapshot(...args)
export const usageLimitsRefresh: BackendApi["usageLimitsRefresh"] = (...args) =>
  getDefaultBackendApi().usageLimitsRefresh(...args)
export const usageLimitsSaveSettings: BackendApi["usageLimitsSaveSettings"] = (
  ...args
) => getDefaultBackendApi().usageLimitsSaveSettings(...args)
export const workTaskGeneratePrText: BackendApi["workTaskGeneratePrText"] = (
  ...args
) => getDefaultBackendApi().workTaskGeneratePrText(...args)
export const workTaskGeneratePrTextCancel: BackendApi["workTaskGeneratePrTextCancel"] =
  (...args) => getDefaultBackendApi().workTaskGeneratePrTextCancel(...args)
export const getPrTextSettings: BackendApi["getPrTextSettings"] = (...args) =>
  getDefaultBackendApi().getPrTextSettings(...args)
export const setPrTextSettings: BackendApi["setPrTextSettings"] = (...args) =>
  getDefaultBackendApi().setPrTextSettings(...args)
export const deletePrTextSettings: BackendApi["deletePrTextSettings"] = (
  ...args
) => getDefaultBackendApi().deletePrTextSettings(...args)
export const workTaskGuide: BackendApi["workTaskGuide"] = (...args) =>
  getDefaultBackendApi().workTaskGuide(...args)
export const workTaskAddNote: BackendApi["workTaskAddNote"] = (...args) =>
  getDefaultBackendApi().workTaskAddNote(...args)
export const submitSessionFeedbackOutcome: BackendApi["submitSessionFeedbackOutcome"] =
  (...args) => getDefaultBackendApi().submitSessionFeedbackOutcome(...args)
export const exchangeSessionFeedbackHandle: BackendApi["exchangeSessionFeedbackHandle"] =
  (...args) => getDefaultBackendApi().exchangeSessionFeedbackHandle(...args)
export const acpGetPromptOriginal: BackendApi["acpGetPromptOriginal"] = (
  ...args
) => getDefaultBackendApi().acpGetPromptOriginal(...args)
