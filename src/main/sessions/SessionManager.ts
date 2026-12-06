import { SessionWorkingFolders } from "../workingFolders/SessionWorkingFolders";
import { AgentWorktrees } from "../workingFolders/AgentWorktrees";
import { saveSessionMeta } from "../storage/sessionMeta";
import { metaFromSession } from "../storage/metaFromSession";
import type { BrowserWindow } from "electron";
import type { AgentKind } from "../../shared/agentKind";
import type { AppSettings } from "../../shared/appSettings";
import type { ConfigMenuCategory } from "../../shared/configMenuCategory";
import type { CreateSessionInput } from "../../shared/createSessionInput";
import type { PullRequestSnooze } from "../../shared/pullRequestSnooze";
import type { Session } from "../../shared/session";
import type { SessionConfigPickers } from "../../shared/sessionConfigPickers";
import type { TranscriptTurn } from "../../shared/transcript";
import { loadState } from "../storage/persist";
import { getAppSettings, hydrateAppSettings } from "../appSettings";
import { ComposerDrafts } from "./ComposerDrafts";
import { SessionBookmarks } from "./SessionBookmarks";
import { SessionState } from "./SessionState";
import { SessionPersistence } from "./SessionPersistence";
import { SessionHydration } from "./SessionHydration";
import { SessionAgents } from "./SessionAgents";
import { UsageLimitResumer } from "./UsageLimitResumer";
import { SessionFind } from "./SessionFind";
import { SessionRail } from "./SessionRail";
import { SessionSnoozes } from "./SessionSnoozes";
import { HomeSession } from "../home/HomeSession";
import type { SessionDeps } from "./SessionDeps";
import type { SessionObserver } from "./SessionObserver";
import type { SessionEventListener } from "./SessionEventListener";
import { restoreSavedState } from "./restoreSavedState";
import { enforceSessionListMax } from "./enforceSessionListMax";
import { createSession } from "./createSession";
import { rememberRecentFolder } from "./rememberRecentFolder";
import { recentFolders } from "./recentFolders";
import { reopenArchivedSession } from "./reopenArchivedSession";
import { forkSession } from "./forkSession";
import { continueSession } from "./continueSession";
import { setActiveTab } from "./setActiveTab";
import { navigateToEvent } from "./navigateToEvent";
import { noteVoice } from "./noteVoice";
import { promptSession } from "./promptSession";
import { resumeInterruptedSessions } from "./resumeInterruptedSessions";
import { interruptedSessionIds } from "./interruptedSessionIds";
import { interruptSessionsForQuit } from "./interruptSessionsForQuit";
import { updateSessionSettings } from "./updateSessionSettings";
import { showSessionConfigMenu } from "./showSessionConfigMenu";
import { getSessionConfigPickers } from "./getSessionConfigPickers";
import { setSessionConfigOption } from "./setSessionConfigOption";
import { setSessionUnread } from "./setSessionUnread";
import { SessionShell } from "./SessionShell";

/** Main-process API for sessions, tabs and prompts; delegates to collaborators. */
export class SessionManager {
  private state = new SessionState();
  readonly bookmarks = new SessionBookmarks(
    this,
    (sessionId, snapshot) => this.state.send("bookmarks:changed", { sessionId, snapshot }),
  );
  readonly composerDrafts = new ComposerDrafts(
    (id) => this.state.sessions.has(id),
    (sessionId, draft) => this.state.send("composerDraft:changed", { sessionId, draft }),
  );
  private persistence = new SessionPersistence(this.state);
  private hydration = new SessionHydration(this.state, this.persistence);
  private resumer = new UsageLimitResumer(this.state, (sessionId, text) => this.enqueuePrompt(sessionId, text));
  readonly workingFolders = new SessionWorkingFolders({
    getSession: (id) => this.state.sessions.get(id),
    ensure: (id) => this.hydration.ensure(id),
    save: (session) => saveSessionMeta(session.id, metaFromSession(session)),
    emit: () => this.state.emitSessions(),
  });
  private worktrees = new AgentWorktrees(this.workingFolders);
  private agents = new SessionAgents(this.state, this.persistence, this.hydration, this.resumer, this.worktrees);
  private find = new SessionFind(this.state);
  private deps: SessionDeps = {
    state: this.state,
    persistence: this.persistence,
    hydration: this.hydration,
    agents: this.agents,
  };
  private rail = new SessionRail(this.deps);
  private snoozes = new SessionSnoozes(this.deps);
  readonly shell = new SessionShell(this.deps, (sessionId) => this.cancelPrompt(sessionId));
  readonly home = new HomeSession(this.deps);

  setWindow(win: BrowserWindow): void {
    this.state.window = win;
    const sessionId = this.state.activeTabId;
    if (sessionId) this.agents.refreshCommandsIfNeeded(sessionId);
  }

  setObserver(observer: SessionObserver | null): void {
    this.state.observer = observer;
  }

  /** Receive every event sent to the renderer; returns an unsubscribe. */
  subscribe(listener: SessionEventListener): () => void {
    return this.state.listeners.subscribe(listener);
  }

  async init(): Promise<void> {
    const saved = await loadState();
    hydrateAppSettings(saved?.settings);
    if (saved) await restoreSavedState(this.deps, saved);
    this.snoozes.start();
    await this.trimRail();
    this.agents.ensureWarm(getAppSettings().lastCwd);
    void this.home.sync().catch(console.error);
    this.resumer.start();
  }

  persist(): Promise<void> {
    return this.persistence.persist();
  }

  getSettings(): AppSettings {
    return getAppSettings();
  }

  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    return updateSessionSettings(this.deps, this.home, patch);
  }

  /** New sessions pick up saved MCP servers or an updated agent CLI; open ones keep theirs until they reconnect. */
  restartWarmAgents(): void {
    this.agents.restartWarm();
  }

  list() {
    return this.state.sessionListPayload();
  }

  get newSessionDraft() {
    return this.agents.draft;
  }

  pinSession(sessionId: string): boolean {
    return this.rail.pin(sessionId);
  }

  unpinSession(sessionId: string): void {
    this.rail.unpin(sessionId);
  }

  snoozeSession(sessionId: string, at: unknown, inMinutes?: number): Promise<number> {
    return this.snoozes.snooze(sessionId, at, inMinutes);
  }

  startPullRequestSnoozePolling(): void {
    this.snoozes.startPullRequestPolling();
  }

  snoozeSessionForPullRequest(sessionId: string, url: unknown, condition: PullRequestSnooze["condition"]): Promise<void> {
    return this.snoozes.snoozeForPullRequest(sessionId, url, condition);
  }

  /** Folders the new session forms on the Mac and iPhone offer, most recent first. */
  recentFolders(): string[] {
    return recentFolders(this.state);
  }

  /** `focus: false` adds the session to the rail without switching to it (control API, crons). */
  async createSession(
    input: CreateSessionInput,
    { focus = true }: { focus?: boolean } = {},
  ): Promise<Session> {
    // Cron runs repeat a saved folder; they aren't a pick worth suggesting again.
    if (!input.cron) rememberRecentFolder(input.cwd);
    const session = await createSession(this.deps, input, focus);
    await this.trimRail(session.id);
    if (input.prompt && session.status !== "error") await this.enqueuePrompt(session.id, input.prompt);
    // Commands don't need the agent, so they run even if it failed to start.
    if (input.shell) await this.shell.run(session.id, input.shell);
    return session;
  }

  /** `focus: false` adds the fork to the rail without switching to it (control API). */
  async forkSession(
    sessionId: string,
    eventId?: string,
    { focus = true }: { focus?: boolean } = {},
  ): Promise<Session> {
    const session = await forkSession(this.deps, sessionId, eventId, focus);
    await this.trimRail(session.id);
    return session;
  }

  /** Continue with: switch the session to `agent` in place; `focus: false` keeps the current view (control API). */
  continueWith(sessionId: string, agent: AgentKind, { focus = true }: { focus?: boolean } = {}): Promise<Session> {
    return continueSession(this.deps, (id) => this.cancelPrompt(id), sessionId, agent, focus);
  }

  /** Keep the rail under sessionListMax after it grows. */
  private async trimRail(keepId?: string): Promise<void> {
    if (await enforceSessionListMax(this.deps, keepId)) await this.persistence.persistStateFile();
  }

  closeSession(sessionId: string): Promise<void> {
    return this.rail.close(sessionId);
  }

  renameSession(sessionId: string, title: string): void {
    this.rail.rename(sessionId, title);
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

  setActiveTab(tabId: string): Promise<void> {
    return setActiveTab(this.deps, tabId);
  }

  /** Add what voice heard or said to the session's chat; returns the turn it landed in (see noteVoice). */
  noteVoice(sessionId: string, kind: "heard" | "said", text: string, openTurnId: string | null): Promise<string | null> {
    return noteVoice(this.deps, sessionId, kind, text, openTurnId);
  }

  navigateToEvent(sessionId: string, turnId: string, eventId: string): Promise<void> {
    return navigateToEvent(this.deps, sessionId, turnId, eventId);
  }

  /** Reopen an archived on-disk session onto the rail without changing the desktop's active tab. */
  reopenSession(sessionId: string): Promise<Session | null> {
    return reopenArchivedSession(this.deps, sessionId);
  }

  /** Start uncapped history search; progress arrives via find:progress / find:done. */
  startFindInSessions(query: string, searchId: number): { searchId: number } {
    return this.find.start(query, searchId);
  }

  /** Run an independent streaming history search for remote clients. */
  streamFindInSessions(
    query: string,
    isCurrent: () => boolean,
    send: (channel: string, payload: unknown) => void,
  ): Promise<void> {
    return this.find.stream(query, isCurrent, send);
  }

  stopFindInSessions(): void {
    this.find.stop();
  }

  async setPlanningMode(sessionId: string, active: boolean): Promise<void> {
    const session = await this.hydration.ensure(sessionId);
    if (!session) throw new Error("No session");
    const acp = await this.agents.ensureSession(session);
    await acp.setPlanningMode(active);
    await this.persist();
  }

  async buildPlan(sessionId: string, eventId: string): Promise<void> {
    await promptSession(this.deps, sessionId, { planEventId: eventId }, false);
  }

  /** Send `resume` to every session interrupted by quitting. */
  resumeInterrupted(): Promise<void> {
    return resumeInterruptedSessions(this.deps);
  }

  /** Accept a prompt and return its turn id without waiting for the turn to finish. */
  enqueuePrompt(sessionId: string, text: string, messageId?: string): Promise<string> {
    return promptSession(this.deps, sessionId, text, false, messageId);
  }

  /** Stops the running turn, and calls off a pending usage-limit resume. */
  async cancelPrompt(sessionId: string): Promise<void> {
    this.resumer.cancel(sessionId);
    await this.state.agents.get(sessionId)?.cancel();
    await this.persist();
  }

  /** Model or effort picker; choosing a value sets it on the agent. */
  showConfigMenu(win: BrowserWindow | null, sessionId: string, category: ConfigMenuCategory): Promise<void> {
    return showSessionConfigMenu(this.deps, win, sessionId, category);
  }

  /** Model, effort and per-model choices for a remote picker; connects the agent if needed. */
  getConfigPickers(sessionId: string): Promise<SessionConfigPickers> {
    return getSessionConfigPickers(this.deps, sessionId);
  }

  /** Pick a model, effort or per-model setting; returns the updated choices. */
  setConfigOption(sessionId: string, configId: string, value: string): Promise<SessionConfigPickers> {
    return setSessionConfigOption(this.deps, sessionId, configId, value);
  }

  respondAskQuestion(requestId: string, outcome: unknown): void {
    const { state } = this;
    const sessionId = state.askOwners.get(requestId);
    if (!sessionId) return;
    state.askOwners.delete(requestId);
    state.agents.get(sessionId)?.respondAskQuestion(requestId, outcome);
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
    this.resumer.stop();
    this.snoozes.stop();
    this.state.shells.stopAll();
    await interruptSessionsForQuit(this.deps, interruptedIds);
    await this.persist();
    await this.newSessionDraft.discard();
    await this.state.warm.dispose();
    for (const s of this.state.agents.values()) {
      await s.dispose();
    }
  }
}
