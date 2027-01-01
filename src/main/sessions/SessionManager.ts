import type { IpcCaller } from "../ipc/IpcCaller";
import { removeLeftoverSandboxes } from "../agent37/removeLeftoverSandboxes";
import { addRequestedSnooze } from "./addRequestedSnooze";
import { SessionWorkingFolders } from "../workingFolders/SessionWorkingFolders";
import { AgentWorktrees } from "../workingFolders/AgentWorktrees";
import { saveSessionMeta } from "../storage/sessionMeta";
import type { BrowserWindow } from "electron";
import type { AgentKind } from "../../shared/agentKind";
import type { AppSettings } from "../../shared/appSettings";
import type { CreateSessionInput } from "../../shared/createSessionInput";
import type { Session } from "../../shared/session";
import type { TranscriptTurn } from "../../shared/transcript";
import { loadState } from "../storage/persist";
import { getAppSettings, hydrateAppSettings } from "../appSettings";
import { migrateMcpEnabled } from "../mcp/custom/migrateMcpEnabled";
import { ComposerDrafts } from "./ComposerDrafts";
import { SessionBookmarks } from "./SessionBookmarks";
import { SessionState } from "./SessionState";
import { SessionPersistence } from "./SessionPersistence";
import { SessionHydration } from "./SessionHydration";
import { SessionAgents } from "./SessionAgents";
import { UsageLimits } from "./UsageLimits";
import { SessionFind } from "./SessionFind";
import { HistoryCleanup } from "../history/HistoryCleanup";
import { SessionRail } from "./SessionRail";
import { SessionPullRequests } from "./SessionPullRequests";
import { SessionSnoozes } from "./SessionSnoozes";
import type { SessionDeps } from "./SessionDeps";
import type { SessionView } from "./SessionView";
import { SessionViews } from "./SessionViews";
import type { SessionObserver } from "./SessionObserver";
import { restoreSavedState } from "./restoreSavedState";
import { startupTimings } from "../lifecycle/startupTimings";
import { createSandboxSession } from "./createSandboxSession";
import { createSession } from "./createSession";
import { createTodoSession } from "./createTodoSession";
import { rememberRecentFolder } from "./rememberRecentFolder";
import { recentFolders } from "./recentFolders";
import { reopenArchivedSession } from "./reopenArchivedSession";
import { forkSession } from "./forkSession";
import { continueSession } from "./continueSession";
import { setActiveTab } from "./setActiveTab";
import { openSession } from "./openSession";
import { addSessionNotice } from "./addSessionNotice";
import { promptSession } from "./promptSession";
import { stopSending } from "./stopSending";
import { resumeInterruptedSessions } from "./resumeInterruptedSessions";
import { retrySandbox } from "./retrySandbox";
import { interruptedSessionIds } from "./interruptedSessionIds";
import { interruptSessionsForQuit } from "./interruptSessionsForQuit";
import { updateSessionSettings } from "./updateSessionSettings";
import { SessionConfig } from "./SessionConfig";
import { setSessionUnread } from "./setSessionUnread";
import { SessionShell } from "./SessionShell";
import { SessionPermissions } from "./SessionPermissions";
import { SessionQuestions } from "./SessionQuestions";
import { checkWorkflowInput } from "../workflows/checkWorkflowInput";
import { WorkflowRunner } from "../workflows/WorkflowRunner";
import { SystemLoadMonitor } from "../systemLoad/SystemLoadMonitor";

/** Main-process API for sessions, tabs and prompts; delegates to collaborators. */
export class SessionManager {
  private state = new SessionState();
  readonly bookmarks = new SessionBookmarks(
    this,
    (sessionId, snapshot) => this.state.send("bookmarks:changed", { sessionId, snapshot }),
  );
  /** What each open window shows. */
  readonly views = new SessionViews(this.state);
  readonly composerDrafts = new ComposerDrafts(
    (id) => this.state.sessions.has(id),
    (sessionId, draft) => this.state.send("composerDraft:changed", { sessionId, draft }),
  );
  private persistence = new SessionPersistence(this.state);
  private hydration = new SessionHydration(this.state, this.persistence);
  private usageLimits = new UsageLimits(this.state, () => this.deps);
  readonly workingFolders = new SessionWorkingFolders({
    getSession: (id) => this.state.sessions.get(id),
    save: saveSessionMeta,
    emit: () => this.state.emitSessions(),
  });
  private worktrees = new AgentWorktrees(this.workingFolders);
  private agents = new SessionAgents(
    this.state, this.persistence, this.hydration, this.usageLimits, this.worktrees,
    (id, inputs) => addRequestedSnooze(this, id, { type: "time", inputs }),
  );
  /** Find in History across every session on disk. */
  readonly find = new SessionFind(this.persistence);
  private deps: SessionDeps = {
    state: this.state,
    persistence: this.persistence,
    hydration: this.hydration,
    agents: this.agents,
    clearSnooze: (id) => this.snoozes.clear(id),
  };
  /** Moves old sessions to the Trash past the limits in Settings. */
  readonly historyCleanup = new HistoryCleanup(this.deps, this.find);
  private rail = new SessionRail(this.deps);
  readonly pullRequests = new SessionPullRequests(this.deps);
  /** Each session's snooze; a snoozed session leaves Pinned until its snooze ends. */
  readonly snoozes: SessionSnoozes = new SessionSnoozes(this.deps, this.pullRequests, (session, snooze, end) =>
    this.workflows.waitEnded(session, snooze, end));
  readonly workflows: WorkflowRunner = new WorkflowRunner(this.deps, {
    snoozes: () => this.snoozes,
    createSession: (input) => this.createSession(input, { view: null }),
    closeSession: (id) => this.closeSession(id),
  });
  readonly config = new SessionConfig(this.deps);
  readonly shell = new SessionShell(this.deps, (sessionId) => this.cancelPrompt(sessionId));
  readonly permissions = new SessionPermissions(this.state);
  readonly backgroundTasks = this.state.backgroundTasks;
  readonly systemLoad = new SystemLoadMonitor(this.state);
  readonly questions = new SessionQuestions(this.state, (sessionId, requestId, reply) =>
    this.workflows.answerApproval(sessionId, requestId, reply));

  /** This computer's own window, or null once it closes. */
  setWindow(win: BrowserWindow | null): void {
    this.state.window = win;
    const sessionId = this.state.activeTabId;
    if (win && sessionId) this.agents.refreshCommandsIfNeeded(sessionId);
  }

  setObserver(observer: SessionObserver | null): void {
    this.state.observer = observer;
  }

  /** Receive every event sent to the renderer; returns an unsubscribe. */
  readonly subscribe = this.state.listeners.subscribe;

  async init(): Promise<void> {
    const saved = await loadState();
    startupTimings.mark("sessions.loadState");
    hydrateAppSettings(saved?.settings);
    if (saved) await restoreSavedState(this.deps, saved);
    startupTimings.mark("sessions.restore");
    // After the restore: saving settings also saves the rail, which would be empty before it.
    await migrateMcpEnabled(() => this.persistence.persistStateFile());
    startupTimings.mark("sessions.migrate");
    this.pullRequests.start();
    this.snoozes.start();
    await this.rail.trim();
    startupTimings.mark("sessions.trim");
    this.usageLimits.start();
  }

  /** Warm the last agent and maybe resume interrupted sessions. The desktop app waits for its window. */
  startBackground({ resume }: { resume: boolean }): void {
    this.agents.ensureWarm(getAppSettings().lastCwd);
    void removeLeftoverSandboxes(this.deps).catch(console.error);
    if (resume) void this.resumeInterrupted().catch(console.error);
  }

  persist(): Promise<void> {
    return this.persistence.persist();
  }

  getSettings(): AppSettings {
    return getAppSettings();
  }

  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    return updateSessionSettings(this.deps, this.historyCleanup, patch);
  }

  /** New sessions pick up saved MCP servers or an updated agent CLI; open ones keep theirs until they reconnect. */
  restartWarmAgents(): void {
    this.agents.restartWarm();
  }

  list(view?: SessionView) {
    return this.state.sessionListPayload(view);
  }

  get newSessionDraft() {
    return this.agents.draft;
  }

  /** Pinning wakes a snoozed session: it ends its snooze. */
  pinSession(sessionId: string): boolean {
    this.snoozes.clear(sessionId);
    return this.rail.pin(sessionId);
  }

  unpinSession(sessionId: string, options?: { stopAgent?: boolean }): void {
    this.rail.unpin(sessionId, options);
  }

  /** Folders the new session forms on the Mac and iPhone offer, most recent first. */
  recentFolders(): string[] {
    return recentFolders(this.state);
  }

  /** `view` is the window that switches to it; null only adds it to the rail (control API, crons). */
  async createSession(
    input: CreateSessionInput, { view = this.views.main }: { view?: SessionView | null } = {},
  ): Promise<Session> {
    const workflow = await checkWorkflowInput(input);
    // Remember the phone's MCP choices only after validating the selected workflow.
    if (input.rememberConfig && input.mcpServersOff) {
      await this.updateSettings({ lastMcpServersOff: input.mcpServersOff });
    }
    // Cron runs repeat a saved folder; they aren't a pick worth suggesting again.
    if (!input.cron && input.sandboxRepo === undefined) rememberRecentFolder(input.cwd);
    const create = input.sandboxRepo !== undefined ? createSandboxSession : input.todo ? createTodoSession : createSession;
    const session = await create(this.deps, input, view ? [view] : []);
    await this.rail.trim(session.id);
    if (input.todo || session.sandbox) return session;
    if (session.status !== "error") {
      if (workflow) await this.workflows.start(session.id, workflow, input.prompt ?? "");
      else if (input.prompt) await this.enqueuePrompt(session.id, input.prompt);
    }
    // Commands don't need the agent, so they run even if it failed to start.
    if (input.shell) await this.shell.run(session.id, input.shell);
    return session;
  }

  /** `view` is the window that switches to the fork; null only adds it to the rail (control API). */
  async forkSession(
    sessionId: string,
    eventId?: string,
    { view = this.views.main }: { view?: SessionView | null } = {},
  ): Promise<Session> {
    const session = await forkSession(this.deps, sessionId, eventId, view);
    await this.rail.trim(session.id);
    return session;
  }

  /** Continue with: switch the session to `agent` in place, shown in `view`; null keeps every view (control API). */
  continueWith(
    sessionId: string, agent: AgentKind, { view = this.views.main }: { view?: SessionView | null } = {},
  ): Promise<Session> {
    return continueSession(this.deps, (id) => this.cancelPrompt(id), sessionId, agent, { view });
  }

  closeSession(sessionId: string, confirm?: IpcCaller["confirm"]): Promise<void> {
    return this.rail.close(sessionId, confirm);
  }

  renameSession(sessionId: string, title: string): void {
    this.rail.rename(sessionId, title);
  }

  setSessionTags(sessionId: string, tags: unknown): string[] {
    return this.rail.setTags(sessionId, tags);
  }

  setSessionUnread(sessionId: string, unread: boolean): void {
    setSessionUnread(this.deps, sessionId, unread);
  }

  getSession(sessionId: string): Session | undefined {
    return this.state.sessions.get(sessionId);
  }

  /** One session in the same shape `list()` reports it. */
  getSessionPayload(sessionId: string): Session | undefined {
    const session = this.state.sessions.get(sessionId);
    return session && this.state.sessionPayload(session);
  }

  setActiveTab(tabId: string, view?: SessionView): Promise<void> {
    return setActiveTab(this.deps, tabId, view);
  }

  /** Record a speech error without asking voice to announce its own failure. */
  noteVoiceError(sessionId: string, text: string): Promise<void> {
    return addSessionNotice(this.deps, sessionId, text, { report: "none" });
  }

  /** Open or reopen a session in `view`; false when it is no longer on disk. */
  openSession(sessionId: string, view?: SessionView): Promise<boolean> {
    return openSession(this.deps, sessionId, view);
  }

  /** Reopen an archived on-disk session onto the rail without changing the desktop's active tab. */
  reopenSession(sessionId: string): Promise<Session | null> {
    return reopenArchivedSession(this.deps, sessionId);
  }

  /** Try Again in a sandbox session that couldn't start. */
  retrySandbox(sessionId: string): Promise<void> {
    return retrySandbox(this.deps, sessionId);
  }

  /** Send `resume` to every session interrupted by quitting. */
  resumeInterrupted(): Promise<void> {
    return resumeInterruptedSessions(this.deps);
  }

  /** Accept a prompt and return its turn id without waiting for the turn to finish. */
  enqueuePrompt(
    sessionId: string, text: string, options: { messageId?: string; fromUser?: boolean } = {},
  ): Promise<string> {
    return promptSession(this.deps, sessionId, text, options);
  }

  /** Stops the running turn or a message waiting for its agent, and calls off a usage-limit resume or Auto continue. */
  async cancelPrompt(sessionId: string): Promise<void> {
    this.usageLimits.cancel(sessionId);
    if (!stopSending(this.state, sessionId)) await this.state.agents.get(sessionId)?.cancel();
    await this.persist();
  }

  async getTranscript(sessionId: string): Promise<TranscriptTurn[]> {
    await this.hydration.ensure(sessionId);
    return this.state.transcripts.get(sessionId) ?? [];
  }

  /** Chats mid-turn, which a quit would interrupt. */
  runningSessionIds(): string[] {
    return interruptedSessionIds(this.state);
  }

  getSubagentTranscript(sessionId: string, subagentId: string): Promise<TranscriptTurn[]> {
    return this.state.subagentTranscripts.get(sessionId, subagentId);
  }

  async disposeAll(interruptedIds: string[] = []): Promise<void> {
    this.usageLimits.stop();
    this.snoozes.stop();
    this.state.shells.stopAll();
    await interruptSessionsForQuit(this.deps, interruptedIds);
    await this.persist();
    await this.newSessionDraft.dispose();
    await this.state.warm.dispose();
    for (const agent of this.state.agents.values()) await agent.dispose();
  }
}
