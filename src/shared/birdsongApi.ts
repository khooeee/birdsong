import type { HistoryLimits } from "./historyLimits";
import type { HistoryStatus } from "./historyStatus";
import type { BirdsongEvents, SessionListPayload } from "./birdsongEvents";
import type { ComposerDraft } from "./composerDraft";
import type { SessionBookmarkSnapshot } from "./sessionBookmarkSnapshot";
import type { WorkingFolder } from "./workingFolder";
import type { GitDiffScope, GitDiffSnapshot, GitFilePatch } from "./gitDiff";
import type { AgentQuestionReply } from "./agentQuestionReply";
import type { AgentKind } from "./agentKind";
import type { AgentUsage } from "./agentUsage";
import type { AgentHealth } from "./agentHealth";
import type { AgentUpdateResult } from "./agentUpdateResult";
import type { ResetCreditOutcome } from "./resetCreditOutcome";
import type { UsageAgent } from "./usageAgent";
import type { AppSettings } from "./appSettings";
import type { ThemeSettings } from "./themeSettings";
import type { ComputersApi } from "./computersApi";
import type { ConfigMenuCategory } from "./configMenuCategory";
import type { Cores3Event } from "./cores3Event";
import type { Cores3Status } from "./cores3Status";
import type { CreateSessionInput } from "./createSessionInput";
import type { CronInput } from "./cronInput";
import type { SnoozeRequest } from "./snoozeRequest";
import type { CronRunResult } from "./cronRunResult";
import type { CronsSnapshot } from "./cronsSnapshot";
import type { Workflow } from "./workflow";
import type { WorkflowsSnapshot } from "./workflowsSnapshot";
import type { DirListing } from "./dirListing";
import type { FindInFilesResult } from "./findInFilesResult";
import type { HomeChangeCheck } from "./homeChangeCheck";
import type { McpProblem } from "./mcpProblem";
import type { SessionMcpChoices } from "./sessionMcpChoices";
import type { SecretKeyInfo } from "./secretKeyInfo";
import type { RemoteStatus } from "./remoteStatus";
import type { EditContextMenuOptions } from "./editContextMenuOptions";
import type { FileContent } from "./fileContent";
import type { SystemLoad } from "./systemLoad";
import type { TerminalCommand } from "./terminalCommand";
import type { FileMenuAction } from "./fileMenuAction";
import type { FileWriteResult } from "./fileWriteResult";
import type { InworldVoice } from "./inworldVoice";
import type { PersistedExplorer } from "./persistedExplorer";
import type { Session } from "./session";
import type { SessionConfigPickers } from "./sessionConfigPickers";
import type { NewSessionDraftChoices } from "./newSessionDraftChoices";
import type { TranscriptTurn } from "./transcript";
import type { UnsavedChoice } from "./unsavedChoice";
import type { VoiceConnectionEvent } from "./voiceConnectionEvent";
import type { VoicePreferences } from "./voicePreferences";
import type { VoiceStatus } from "./voiceStatus";

type Subscription<K extends keyof BirdsongEvents> = (cb: (payload: BirdsongEvents[K]) => void) => () => void;

export interface BirdsongApi extends ComputersApi {
  /** Agents whose CLI and ACP adapter are installed. */
  availableAgents: () => Promise<AgentKind[]>;
  /** Installed agents the Usage window shows, in display order. */
  usageAgents: () => Promise<UsageAgent[]>;
  /** Runs the agent's own usage command now; undefined for agents without usage. */
  readAgentUsage: (agent: AgentKind) => Promise<AgentUsage | undefined>;
  /** Spends one earned Codex reset. Only Birdsong's Use reset button calls this, after a confirm. */
  consumeCodexResetCredit: (creditId: string) => Promise<ResetCreditOutcome>;
  /** Checks the agent's own CLI now: install, version and sign-in. */
  readAgentHealth: (agent: AgentKind) => Promise<AgentHealth>;
  /** Updates the agent's CLI through whatever installed it; updates run one at a time. */
  updateAgentCli: (agent: AgentKind) => Promise<AgentUpdateResult>;
  /** CPU and memory use of the computer whose sessions the window shows, over the last few seconds. */
  readSystemLoad: () => Promise<SystemLoad>;
  /** Null when `cwd` doesn't exist yet, so no agent starts there. The agent leaves out `mcpServersOff`. */
  startSessionDraft: (
    id: string,
    agent: AgentKind,
    cwd: string,
    mcpServersOff: string[],
  ) => Promise<NewSessionDraftChoices | null>;
  selectSessionDraftConfig: (id: string, category: ConfigMenuCategory, value: string) => Promise<NewSessionDraftChoices>;
  discardSessionDraft: (id: string) => Promise<void>;
  /** Slash commands for the new-session draft, including ones that arrive after it starts. */
  onSessionDraftCommands: Subscription<"sessionDraft:commands">;
  createSession: (input: CreateSessionInput) => Promise<Session>;
  /** Session Folders to suggest for a new session, most recent first; shared with the iPhone app. */
  recentFolders: () => Promise<string[]>;
  forkSession: (sessionId: string, eventId?: string) => Promise<Session>;
  /** Continue with: the same session carries on with `agent`. */
  continueSession: (sessionId: string, agent: AgentKind) => Promise<Session>;
  closeSession: (sessionId: string) => Promise<void>;
  renameSession: (sessionId: string, title: string) => Promise<void>;
  setSessionTags: (sessionId: string, tags: string[]) => Promise<void>;
  pinSession: (sessionId: string) => Promise<void>;
  /** `stopAgent` also stops the session's agent once it has no work left. */
  unpinSession: (sessionId: string, options?: { stopAgent?: boolean }) => Promise<void>;
  snoozeSession: (sessionId: string, request: SnoozeRequest) => Promise<void>;
  wakeSnoozeGroup: (group: string) => Promise<string[]>;
  sessionPullRequestUrls: (sessionId: string) => Promise<string[]>;
  addSessionPullRequest: (sessionId: string, url: string) => Promise<void>;
  removeSessionPullRequest: (sessionId: string, url: string) => Promise<void>;
  /** Cancels the snooze and pins the session. */
  cancelSnooze: (sessionId: string) => Promise<void>;
  /** Cancels the snooze and moves the session to the top of Recent, not Pinned. */
  cancelSnoozeToRecent: (sessionId: string) => Promise<void>;
  setSessionUnread: (sessionId: string, unread: boolean) => Promise<void>;
  /** Opens the folder holding the session's saved data in Finder, not its project folder. */
  openSessionFolder: (sessionId: string) => Promise<void>;
  setActiveTab: (tabId: string) => Promise<void>;
  /** Show the Home session, starting it if needed; false when Home is off. */
  openHome: () => Promise<boolean>;
  /** Replace the Home chat with an empty one, asking first if it's mid-turn. */
  startFreshHome: () => Promise<void>;
  /** Validate a Home folder and agent before saving them, asking first if that would stop a running Home turn. */
  checkHomeChange: (cwd: string, agent: AgentKind) => Promise<HomeChangeCheck>;
  listSessions: () => Promise<SessionListPayload>;
  /** Record one renderer launch stage in the startup timing file. */
  markStartup: (mark: string) => void;
  readComposerDraft: (sessionId: string) => Promise<ComposerDraft>;
  saveComposerDraft: (sessionId: string, text: string) => Promise<ComposerDraft>;
  onComposerDraft: Subscription<"composerDraft:changed">;
  readSessionBookmarks: (sessionId: string) => Promise<SessionBookmarkSnapshot>;
  setSessionBookmark: (sessionId: string, turnId: string, eventId: string, saved: boolean) => Promise<SessionBookmarkSnapshot>;
  onSessionBookmarks: Subscription<"bookmarks:changed">;
  /** `messageId` becomes the id of the message in the transcript. */
  sendPrompt: (sessionId: string, text: string, draftRevision?: number, messageId?: string) => Promise<void>;
  /** Run a `!` command from the composer on the Mac, in the session's folder, as its own turn. */
  runShell: (sessionId: string, command: string, draftRevision?: number) => Promise<void>;
  /** The Stop button: ends the session's running `!` commands first, else the agent's turn. */
  cancelPrompt: (sessionId: string) => Promise<void>;
  /** Send `resume` to every session interrupted by quitting. */
  resumeInterrupted: () => Promise<void>;
  /** Answer a tool call waiting for approval; false when it is no longer waiting. */
  answerPermission: (sessionId: string, requestId: string, optionId: string) => Promise<boolean>;
  /** Answer or skip the agent question a session waits on; false when it is gone or the reply does not fit it. */
  answerQuestion: (sessionId: string, requestId: string, reply: AgentQuestionReply) => Promise<boolean>;
  /** The end of a background task's output so far; null when the session no longer lists the task. */
  readBackgroundTask: (sessionId: string, taskId: string) => Promise<string | null>;
  /** Ask the agent to stop a background task; false when it did not. */
  stopBackgroundTask: (sessionId: string, taskId: string) => Promise<boolean>;
  pickFolder: (startPath?: string) => Promise<string | null>;
  /** Ask to create `path` when it doesn't exist; false when the user declines. */
  confirmCreateFolder: (path: string) => Promise<boolean>;
  getCrons: () => Promise<CronsSnapshot>;
  saveCrons: (crons: CronInput[], revision: string) => Promise<CronsSnapshot>;
  /** Run a cron now, enabled or not. Resolves once it starts, or with why it couldn't. */
  runCron: (cron: CronInput) => Promise<CronRunResult>;
  getWorkflows: () => Promise<WorkflowsSnapshot>;
  workflowAgentConfig: (agent: AgentKind, modelValue?: string) => Promise<SessionConfigPickers>;
  saveWorkflows: (workflows: Workflow[], revision: string) => Promise<WorkflowsSnapshot>;
  /** Pick one workflow to review in the editor. Cancelling returns null. */
  importWorkflow: () => Promise<Workflow | null>;
  exportWorkflow: (workflow: Workflow) => Promise<void>;
  /** Run a saved workflow in an open session; `input` fills `{{input}}`. */
  startWorkflow: (sessionId: string, name: string, input: string) => Promise<void>;
  /** Move the session's workflow on without its current step. */
  skipWorkflowStep: (sessionId: string) => Promise<void>;
  /** Run the workflow's current step again. */
  retryWorkflowStep: (sessionId: string) => Promise<void>;
  stopWorkflow: (sessionId: string) => Promise<void>;
  getSettings: () => Promise<AppSettings>;
  setKeybindingRecording: (recording: boolean) => void;
  updateSettings: (patch: Partial<AppSettings>) => Promise<AppSettings>;
  /** Settings changed in any window, including this one, or on a phone. */
  onSettingsChanged: Subscription<"settings:changed">;
  getThemeSettings: () => Promise<ThemeSettings>;
  updateThemeSettings: (patch: Partial<ThemeSettings>) => Promise<ThemeSettings>;
  /** Another window saved a new theme. */
  onThemeChanged: Subscription<"theme:changed">;
  /** Custom MCP servers as mcp.json text; empty when there are none. */
  getMcpServers: () => Promise<string>;
  /** MCP servers a new session can turn on or off, and the ones the last new session left out. */
  getSessionMcpChoices: () => Promise<SessionMcpChoices>;
  /** Problems with `text`: errors that block saving it, and servers sessions would leave out. */
  checkMcpServers: (text: string) => Promise<McpProblem[]>;
  /** Rejects invalid text. New sessions use the saved servers. */
  saveMcpServers: (text: string) => Promise<void>;
  /** Mobile remote access: the pairing link and `tailscale serve` setup. */
  getRemoteStatus: () => Promise<RemoteStatus>;
  /** Saved APNs key state (the key itself never leaves main). */
  getApnsKeyInfo: () => Promise<SecretKeyInfo>;
  /** Pick a .p8 and import it into encrypted app storage. */
  pickApnsKey: () => Promise<SecretKeyInfo>;
  /** Delete the saved APNs key. */
  removeApnsKey: () => Promise<SecretKeyInfo>;
  /** Saved Firebase service account state, for Android alerts (the key itself never leaves main). */
  getFcmKeyInfo: () => Promise<SecretKeyInfo>;
  /** Pick a service account JSON and import it into encrypted app storage. */
  pickFcmKey: () => Promise<SecretKeyInfo>;
  /** Delete the saved Firebase service account. */
  removeFcmKey: () => Promise<SecretKeyInfo>;
  /** New token for the mobile apps, which cuts off every paired device (control.json scripts keep theirs); returns the status with the new link. */
  rotateControlToken: () => Promise<RemoteStatus>;
  /** The window's Bluetooth link to a CoreS3 reporting to main, which decides when to connect and what to send. */
  cores3Event: (event: Cores3Event) => void;
  onCores3Command: Subscription<"cores3:command">;
  getCores3Status: () => Promise<Cores3Status>;
  onCores3Status: Subscription<"cores3:status">;
  /** Look for a CoreS3 and pair with it; progress arrives as status. */
  pairCores3: () => Promise<void>;
  /** Stop connecting to the paired CoreS3. */
  forgetCores3: () => Promise<void>;
  /**
   * Save a pasted image to a temp file and return its path.
   * `sessionId` is null in the new-session prompt, which has no session yet.
   */
  savePastedImage: (
    sessionId: string | null,
    image: { mimeType: string; bytes: Uint8Array },
  ) => Promise<string>;
  saveClipboardImage: (sessionId: string | null) => Promise<string | null>;
  /** Popup native Copy (+ Copy Link / Copy Code / Copy Message / Find / Turn Details) at the cursor. */
  showEditContextMenu: (opts?: EditContextMenuOptions) => Promise<void>;
  /** Native Copy / Save… menu for a stored transcript image. */
  showImageContextMenu: (name: string) => Promise<void>;
  /** Popup Cut / Copy / Paste for the composer. */
  showComposerContextMenu: (opts?: {
    canCut?: boolean;
    canCopy?: boolean;
    canSelectAll?: boolean;
  }) => Promise<void>;
  /** The session's model, effort and per-model choices. Connects its agent if needed. */
  getConfigPickers: (sessionId: string) => Promise<SessionConfigPickers>;
  setConfigOption: (sessionId: string, configId: string, value: string) => Promise<SessionConfigPickers>;
  addWorkingFolder: (sessionId: string, path: string) => Promise<WorkingFolder[]>;
  removeWorkingFolder: (sessionId: string, folderId: string) => Promise<WorkingFolder[]>;
  moveWorkingFolder: (sessionId: string, folderId: string, beforeId?: string) => Promise<WorkingFolder[]>;
  /** Absolute editor path; relative input resolves against the Session Folder. */
  resolveSessionPath: (sessionId: string, path: string) => Promise<string>;
  /** Children of an absolute directory inside a registered working folder. */
  listSessionDir: (sessionId: string, relPath: string) => Promise<DirListing>;
  /** Absolute file paths across working folders for Go to File: git's tracked and unignored files in a repo, else a capped folder walk. */
  listSessionFiles: (sessionId: string) => Promise<string[]>;
  findInFiles: (sessionId: string, query: string, matchCase: boolean) => Promise<FindInFilesResult>;
  stopFindInFiles: () => Promise<void>;
  /** GitHub repository page for the Session Folder, or null when unavailable. */
  getGithubRepoUrl: (sessionId: string) => Promise<string | null>;
  getGitDiff: (sessionId: string, scope: GitDiffScope) => Promise<GitDiffSnapshot>;
  getGitPatch: (sessionId: string, root: string, path: string, oldPath: string | undefined,
    scope: GitDiffScope, fullContext: boolean) => Promise<GitFilePatch>;
  /** Native Open File dialog; returns an absolute path, null when cancelled. */
  pickSessionFile: (sessionId: string) => Promise<string | null>;
  /** Files from Finder or the `birdsong` command, sent once `homeFilesReady` says the renderer is listening. */
  onHomeFiles: Subscription<"files:openInHome">;
  homeFilesReady: () => Promise<void>;
  /** The `birdsong` terminal command's names; installing links the missing ones onto PATH. */
  getTerminalCommands: () => Promise<TerminalCommand[]>;
  installTerminalCommands: () => Promise<TerminalCommand[]>;
  /** Editor paths are absolute; legacy relative input still resolves against cwd. */
  readSessionFile: (sessionId: string, relPath: string) => Promise<FileContent>;
  /** Save editor text; `baseMtimeMs` null overwrites even when the file changed on disk. */
  writeSessionFile: (
    sessionId: string,
    relPath: string,
    text: string,
    baseMtimeMs: number | null,
  ) => Promise<FileWriteResult>;
  /**
   * Popup Rename / Delete / Copy Path / Copy Relative Path for a file tree row, led by Add Working Folder when `canAdd`;
   * resolves the pick, or null when it was a copy or nothing.
   */
  showFileContextMenu: (sessionId: string, relPath: string, canAdd: boolean) => Promise<FileMenuAction | null>;
  /** Rename a file or folder under a working folder, keeping it in its folder. */
  renameSessionFile: (sessionId: string, relPath: string, name: string) => Promise<void>;
  /** Confirm, then move a file or folder under a working folder to the Trash; false when cancelled. */
  trashSessionFile: (sessionId: string, relPath: string, unsaved: boolean) => Promise<boolean>;
  /** Native Save As dialog, starting at editor path (or bare name) `suggested`: the chosen editor path, or null when cancelled. */
  pickSaveFile: (sessionId: string, suggested: string) => Promise<string | null>;
  /** Native Save / Don't Save / Cancel for files with unsaved edits. */
  confirmUnsavedChanges: (names: string[]) => Promise<UnsavedChoice>;
  /** Watch the session working folders while its explorer is shown; changes arrive on `onSessionFilesChanged`. */
  watchSessionFiles: (sessionId: string) => Promise<void>;
  unwatchSessionFiles: (sessionId: string) => Promise<void>;
  /** Absolute paths that changed under a watched root; null means too many to list. */
  onSessionFilesChanged: Subscription<"files:changed">;
  /** The session's saved file explorer (tree, tabs, scroll), or null for a fresh one. */
  getExplorerState: (sessionId: string) => Promise<PersistedExplorer | null>;
  saveExplorerState: (sessionId: string, state: PersistedExplorer) => Promise<void>;
  /** Main is about to quit: settle unsaved files, then answer with `quitReady` (false cancels). */
  onPrepareQuit: Subscription<"app:prepareQuit">;
  quitReady: (requestId: number, ok: boolean) => void;
  getTranscript: (sessionId: string) => Promise<TranscriptTurn[]>;
  getSubagentTranscript: (sessionId: string, subagentId: string) => Promise<TranscriptTurn[]>;
  /** Space the session history takes, and what these limits would move to the Trash. */
  checkHistory: (limits: HistoryLimits) => Promise<HistoryStatus>;
  /** Bring the search index up to date before a query is typed. */
  prepareFindInSessions: () => Promise<void>;
  findInSessions: (query: string, searchId: number) => Promise<{ searchId: number }>;
  stopFindInSessions: () => Promise<void>;
  onFindProgress: Subscription<"find:progress">;
  onFindChunk: Subscription<"find:chunk">;
  onFindDone: Subscription<"find:done">;
  onSessionsChanged: Subscription<"sessions:changed">;
  onSessionRemoved: Subscription<"session:removed">;
  onTranscript: Subscription<"transcript">;
  onSubagentTurn: Subscription<"subagent:turn">;
  /** `draft` seeds the composer (fork on a user message). */
  onTranscriptReset: Subscription<"transcript:reset">;
  /** `announced`: voice will read the reply aloud, so skip the completion sound. */
  onPromptComplete: Subscription<"prompt:complete">;
  /** A session's mic: start voice for that session (moving it from any other), or stop it there. */
  toggleVoice: (sessionId: string) => Promise<void>;
  setVoiceMicPaused: (sessionId: string, paused: boolean) => Promise<void>;
  getVoiceStatus: () => Promise<VoiceStatus>;
  getVoicePreferences: () => Promise<VoicePreferences>;
  saveVoicePreferences: (preferences: VoicePreferences) => Promise<VoicePreferences>;
  getVoiceKeyInfo: () => Promise<SecretKeyInfo>;
  /** Save the Inworld API key (encrypted in main); empty removes it. */
  setVoiceKey: (key: string) => Promise<void>;
  /** Voices the saved key's Inworld workspace can use, cached in main until `refresh` or a new key. */
  listVoices: (refresh?: boolean) => Promise<InworldVoice[]>;
  /** Inworld's MP3 sample of a voice, cached in main. */
  getVoicePreview: (voiceId: string) => Promise<Uint8Array>;
  voiceConnection: (event: VoiceConnectionEvent) => void;
  /** Stream one PCM16 16 kHz mono mic chunk to main's speech-to-text while desktop voice is on. */
  voiceDirectAudio: (pcm: ArrayBuffer) => void;
  onVoiceCommand: Subscription<"voice:command">;
  onVoiceStatus: Subscription<"voice:status">;
  onVoiceDirectPlay: Subscription<"voice:direct:play">;
  onNavigateToEvent: Subscription<"navigate-event">;
  navigateToEvent: (sessionId: string, turnId: string, eventId: string) => Promise<void>;
}

declare global {
  interface Window {
    birdsong: BirdsongApi;
  }
}
