import type { ComposerDraft } from "./composerDraft";
import type { SessionBookmarkSnapshot } from "./sessionBookmarkSnapshot";
import type { WorkingFolder } from "./workingFolder";
import type { GitDiffScope, GitDiffSnapshot, GitFilePatch } from "./gitDiff";
import type { ActiveTabId } from "./activeTabId";
import type { CursorAskQuestionRequest } from "./agentRequests";
import type { AgentKind } from "./agentKind";
import type { AgentUsage } from "./agentUsage";
import type { AgentHealth } from "./agentHealth";
import type { AgentUpdateResult } from "./agentUpdateResult";
import type { ResetCreditOutcome } from "./resetCreditOutcome";
import type { UsageAgent } from "./usageAgent";
import type { AppSettings } from "./appSettings";
import type { ThemeSettings } from "./themeSettings";
import type { ConfigMenuCategory } from "./configMenuCategory";
import type { CreateSessionInput } from "./createSessionInput";
import type { CronInput } from "./cronInput";
import type { PullRequestSnooze } from "./pullRequestSnooze";
import type { SessionSnooze } from "./sessionSnooze";
import type { CronsSnapshot } from "./cronsSnapshot";
import type { Workflow } from "./workflow";
import type { WorkflowsSnapshot } from "./workflowsSnapshot";
import type { DirListing } from "./dirListing";
import type { FindInFilesResult } from "./findInFilesResult";
import type { FindInSessionsHit } from "./findInSessionsHit";
import type { HomeChangeCheck } from "./homeChangeCheck";
import type { McpProblem } from "./mcpProblem";
import type { SessionMcpChoices } from "./sessionMcpChoices";
import type { SecretKeyInfo } from "./secretKeyInfo";
import type { RemoteStatus } from "./remoteStatus";
import type { EditContextMenuOptions } from "./editContextMenuOptions";
import type { FileContent } from "./fileContent";
import type { HomeFiles } from "./homeFiles";
import type { TerminalCommand } from "./terminalCommand";
import type { FileMenuAction } from "./fileMenuAction";
import type { FileWriteResult } from "./fileWriteResult";
import type { InworldVoice } from "./inworldVoice";
import type { PersistedExplorer } from "./persistedExplorer";
import type { Session, SlashCommand } from "./session";
import type { NewSessionDraftChoices } from "./newSessionDraftChoices";
import type { TranscriptTurn } from "./transcript";
import type { UnsavedChoice } from "./unsavedChoice";
import type { VoiceCommand } from "./voiceCommand";
import type { VoiceConnectionEvent } from "./voiceConnectionEvent";
import type { VoiceStatus } from "./voiceStatus";

export interface SessionListPayload {
  pinned: Session[];
  unpinned: Session[];
  activeTabId: ActiveTabId;
}

export interface BirdsongApi {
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
  onSessionDraftCommands: (cb: (payload: { id: string; commands: SlashCommand[] }) => void) => () => void;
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
  unpinSession: (sessionId: string) => Promise<void>;
  /** Adds a snooze; one with the same trigger takes the new prompt instead. */
  snoozeSession: (sessionId: string, at: string, prompt?: string) => Promise<SessionSnooze>;
  snoozeSessionForPullRequest: (
    sessionId: string, url: string, condition: PullRequestSnooze["condition"], prompt?: string, rememberUrl?: boolean,
  ) => Promise<SessionSnooze>;
  /** Adds a snooze until another session finishes its work; one already done ends it at once. */
  snoozeSessionAfterSession: (sessionId: string, afterSessionId: string, prompt?: string) => Promise<SessionSnooze>;
  sessionPullRequestUrls: (sessionId: string) => Promise<string[]>;
  addSessionPullRequest: (sessionId: string, url: string) => Promise<void>;
  removeSessionPullRequest: (sessionId: string, url: string) => Promise<void>;
  /** Cancels one snooze; cancelling the last pins the session. */
  cancelSnooze: (sessionId: string, snoozeId: string) => Promise<void>;
  /** Cancels every snooze and moves the session to the top of Recent, not Pinned. */
  cancelSnoozesToRecent: (sessionId: string) => Promise<void>;
  setSessionUnread: (sessionId: string, unread: boolean) => Promise<void>;
  setActiveTab: (tabId: string) => Promise<void>;
  /** Show the Home session, starting it if needed; false when Home is off. */
  openHome: () => Promise<boolean>;
  /** Replace the Home chat with an empty one, asking first if it's mid-turn. */
  startFreshHome: () => Promise<void>;
  /** Validate a Home folder and agent before saving them, asking first if that would stop a running Home turn. */
  checkHomeChange: (cwd: string, agent: AgentKind) => Promise<HomeChangeCheck>;
  listSessions: () => Promise<SessionListPayload>;
  readComposerDraft: (sessionId: string) => Promise<ComposerDraft>;
  saveComposerDraft: (sessionId: string, text: string) => Promise<ComposerDraft>;
  onComposerDraft: (cb: (event: { sessionId: string; draft: ComposerDraft }) => void) => () => void;
  readSessionBookmarks: (sessionId: string) => Promise<SessionBookmarkSnapshot>;
  setSessionBookmark: (sessionId: string, turnId: string, eventId: string, saved: boolean) => Promise<SessionBookmarkSnapshot>;
  onSessionBookmarks: (cb: (event: { sessionId: string; snapshot: SessionBookmarkSnapshot }) => void) => () => void;
  sendPrompt: (sessionId: string, text: string, draftRevision?: number) => Promise<void>;
  setPlanningMode: (sessionId: string, active: boolean) => Promise<void>;
  buildPlan: (sessionId: string, eventId: string) => Promise<void>;
  /** Run a `!` command from the composer on the Mac, in the session's folder, as its own turn. */
  runShell: (sessionId: string, command: string, draftRevision?: number) => Promise<void>;
  /** The Stop button: ends the session's running `!` commands first, else the agent's turn. */
  cancelPrompt: (sessionId: string) => Promise<void>;
  /** Send `resume` to every session interrupted by quitting. */
  resumeInterrupted: () => Promise<void>;
  /** Answer a tool call waiting for approval; false when it is no longer waiting. */
  answerPermission: (sessionId: string, requestId: string, optionId: string) => Promise<boolean>;
  respondAskQuestion: (
    requestId: string,
    outcome:
      | {
          outcome: "answered";
          answers: Array<{ questionId: string; selectedOptionIds: string[] }>;
        }
      | { outcome: "skipped"; reason?: string }
      | { outcome: "cancelled" },
  ) => Promise<void>;
  pickFolder: (startPath?: string) => Promise<string | null>;
  /** Ask to create `path` when it doesn't exist; false when the user declines. */
  confirmCreateFolder: (path: string) => Promise<boolean>;
  getCrons: () => Promise<CronsSnapshot>;
  saveCrons: (crons: CronInput[], revision: string) => Promise<CronsSnapshot>;
  getWorkflows: () => Promise<WorkflowsSnapshot>;
  saveWorkflows: (workflows: Workflow[], revision: string) => Promise<WorkflowsSnapshot>;
  /** Move the session's workflow on without its current step. */
  skipWorkflowStep: (sessionId: string) => Promise<void>;
  /** Run the workflow's current step again. */
  retryWorkflowStep: (sessionId: string) => Promise<void>;
  stopWorkflow: (sessionId: string) => Promise<void>;
  getSettings: () => Promise<AppSettings>;
  setKeybindingRecording: (recording: boolean) => void;
  updateSettings: (patch: Partial<AppSettings>) => Promise<AppSettings>;
  getThemeSettings: () => Promise<ThemeSettings>;
  updateThemeSettings: (patch: Partial<ThemeSettings>) => Promise<ThemeSettings>;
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
  /** New token for the mobile apps (control.json scripts keep theirs); returns the status with the new link. */
  rotateControlToken: () => Promise<RemoteStatus>;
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
  /** Popup the session's model or effort picker; choosing a value sets it on the agent. */
  showConfigMenu: (sessionId: string, category: ConfigMenuCategory) => Promise<void>;
  addWorkingFolder: (sessionId: string, path: string) => Promise<WorkingFolder[]>;
  replaceWorkingFolder: (sessionId: string, folderId: string, path: string) => Promise<WorkingFolder[]>;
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
  onHomeFiles: (cb: (payload: HomeFiles) => void) => () => void;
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
  /** Popup Rename / Delete / Copy Path / Copy Relative Path for a file tree row; resolves a Rename / Delete pick, else null. */
  showFileContextMenu: (sessionId: string, relPath: string) => Promise<FileMenuAction | null>;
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
  onSessionFilesChanged: (cb: (payload: { sessionId: string; folderId: string; paths: string[] | null }) => void) => () => void;
  /** The session's saved file explorer (tree, tabs, scroll), or null for a fresh one. */
  getExplorerState: (sessionId: string) => Promise<PersistedExplorer | null>;
  saveExplorerState: (sessionId: string, state: PersistedExplorer) => Promise<void>;
  /** Main is about to quit: settle unsaved files, then answer with `quitReady` (false cancels). */
  onPrepareQuit: (cb: (payload: { requestId: number }) => void) => () => void;
  quitReady: (requestId: number, ok: boolean) => void;
  getTranscript: (sessionId: string) => Promise<TranscriptTurn[]>;
  getSubagentTranscript: (sessionId: string, subagentId: string) => Promise<TranscriptTurn[]>;
  findInSessions: (query: string, searchId: number) => Promise<{ searchId: number }>;
  stopFindInSessions: () => Promise<void>;
  onFindProgress: (
    cb: (payload: {
      searchId: number;
      scanned: number;
      total: number;
      matchCount: number;
    }) => void,
  ) => () => void;
  onFindChunk: (
    cb: (payload: { searchId: number; added: FindInSessionsHit[] }) => void,
  ) => () => void;
  onFindDone: (
    cb: (payload: { searchId: number; stopped: boolean }) => void,
  ) => () => void;
  onSessionsChanged: (cb: (payload: SessionListPayload) => void) => () => void;
  onSessionRemoved: (cb: (payload: { message: string }) => void) => () => void;
  onTranscript: (
    cb: (payload: { sessionId: string; turn: TranscriptTurn }) => void,
  ) => () => void;
  onSubagentTurn: (
    cb: (payload: { sessionId: string; subagentId: string; turn: TranscriptTurn }) => void,
  ) => () => void;
  /** `draft` seeds the composer (fork on a user message). */
  onTranscriptReset: (
    cb: (payload: { sessionId: string; turns: TranscriptTurn[]; draft?: string }) => void,
  ) => () => void;
  onQuestionSettled: (cb: (payload: { requestId: string }) => void) => () => void;
  onAskQuestion: (cb: (req: CursorAskQuestionRequest) => void) => () => void;
  /** `announced`: the voice agent will speak about it, so skip the completion sound. */
  onPromptComplete: (cb: (payload: { sessionId: string; announced?: boolean }) => void) => () => void;
  /** A session's mic: start voice for that session (moving it from any other), or stop it there. */
  toggleVoice: (sessionId: string) => Promise<void>;
  getVoiceStatus: () => Promise<VoiceStatus>;
  getVoiceKeyInfo: () => Promise<SecretKeyInfo>;
  /** Save the Inworld API key (encrypted in main); empty removes it. */
  setVoiceKey: (key: string) => Promise<void>;
  /** Voices the saved key's Inworld workspace can use, cached in main until `refresh` or a new key. */
  listVoices: (refresh?: boolean) => Promise<InworldVoice[]>;
  /** Inworld's MP3 sample of a voice, cached in main. */
  getVoicePreview: (voiceId: string) => Promise<Uint8Array>;
  /** Exchange the WebRTC SDP offer for Inworld's answer (main holds the key). */
  voiceAnswer: (offerSdp: string) => Promise<string>;
  voiceConnection: (event: VoiceConnectionEvent) => void;
  onVoiceCommand: (cb: (command: VoiceCommand) => void) => () => void;
  onVoiceStatus: (cb: (status: VoiceStatus) => void) => () => void;
  onNavigateToEvent: (cb: (payload: { sessionId: string; turnId: string; eventId: string }) => void) => () => void;
  navigateToEvent: (sessionId: string, turnId: string, eventId: string) => Promise<void>;
}

declare global {
  interface Window {
    birdsong: BirdsongApi;
  }
}
