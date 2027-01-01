import type { BrowserWindow } from "electron";
import type { ActiveTabId } from "../../shared/activeTabId";
import type { Session } from "../../shared/session";
import type { TranscriptTurn } from "../../shared/transcript";
import type { AcpSession } from "../acp/session";
import { WarmSessionPool } from "../acp/WarmSessionPool";
import { AgentForkSupport } from "../acp/AgentForkSupport";
import { AgentSteeringSupport } from "../acp/AgentSteeringSupport";
import { prependPinnedInLists } from "../railLists/prependPinnedInLists";
import { prependUnpinnedInLists } from "../railLists/prependUnpinnedInLists";
import { keepHomeFirst } from "../railLists/keepHomeFirst";
import type { SessionRailLists } from "../railLists/SessionRailLists";
import { SessionBackgroundTasks } from "./SessionBackgroundTasks";
import { SubagentTranscriptStore } from "./SubagentTranscriptStore";
import { IdleAgentReaper } from "./IdleAgentReaper";
import { PendingSends } from "./PendingSends";
import type { SessionObserver } from "./SessionObserver";
import type { SessionView } from "./SessionView";
import type { SessionEvent } from "./SessionEventListener";
import { listenerSet } from "../../shared/listenerSet";
import { ShellRuns } from "../shell/ShellRuns";
import type { ManagedSession } from "./ManagedSession";
import { refreshSessionPullRequests } from "./refreshSessionPullRequests";
import { withLiveSnoozeTitle } from "./withLiveSnoozeTitle";
import { workflowApprovalQuestion } from "../workflows/workflowApprovalQuestion";
import { workflowProgress } from "../workflows/workflowProgress";

/** In-memory session state shared by SessionManager collaborators, plus renderer IPC. */
export class SessionState {
  sessions = new Map<string, ManagedSession>();
  private lists: SessionRailLists = { pinnedIds: [], unpinnedIds: [] };
  private home: string | null = null;
  agents = new Map<string, AcpSession>();
  /** Stops agents of sessions left idle; every status change restarts a session's clock. */
  readonly idleAgents: IdleAgentReaper = new IdleAgentReaper(this);
  readonly backgroundTasks: SessionBackgroundTasks = new SessionBackgroundTasks(this);
  readonly switchingAgents = new Set<string>();
  /** The user's messages waiting for an agent to start. */
  readonly sends = new PendingSends();
  transcripts = new Map<string, TranscriptTurn[]>();
  subagentTranscripts = new SubagentTranscriptStore();
  /** Running `!` commands, and finished ones the agent has not heard about. */
  shells = new ShellRuns();
  hydrated = new Set<string>();
  /** This computer's own window. */
  readonly mainView: SessionView = { activeTabId: null };
  /** Windows on other computers that are connected now. */
  readonly remoteViews = new Set<SessionView>();
  window: BrowserWindow | null = null;
  warm = new WarmSessionPool<AcpSession>();
  forkSupport = new AgentForkSupport();
  steeringSupport = new AgentSteeringSupport();
  observer: SessionObserver | null = null;
  /** Main-process taps on every renderer event (remote clients). */
  listeners = listenerSet<SessionEvent>();

  /** Rail order. Every write keeps Home first, so pinning, forking and reopening never move it. */
  get railLists(): SessionRailLists {
    return this.lists;
  }

  set railLists(lists: SessionRailLists) {
    this.lists = keepHomeFirst(lists, this.home);
  }

  /** The Home session's id, or null while Home is off or being replaced. */
  get homeId(): string | null {
    return this.home;
  }

  set homeId(id: string | null) {
    this.home = id;
    this.lists = keepHomeFirst(this.lists, id);
  }

  /** The session this computer's own window shows, or last showed. */
  get activeTabId(): ActiveTabId {
    return this.mainView.activeTabId;
  }

  /** Every window's view, this computer's first. */
  views(): SessionView[] {
    return [this.mainView, ...this.remoteViews];
  }

  /** Whether an open window shows the session, which counts as reading it. */
  isShown(sessionId: string): boolean {
    if (this.window && this.mainView.activeTabId === sessionId) return true;
    return [...this.remoteViews].some((view) => view.activeTabId === sessionId);
  }

  /** Put a session in a window's main panel, which reads it. */
  setActiveTabId(id: ActiveTabId, view: SessionView = this.mainView): void {
    view.activeTabId = id;
    const session = id ? this.sessions.get(id) : undefined;
    if (session?.unread) session.unread = false;
  }

  prependSession(session: Session, pin = false): void {
    this.sessions.set(session.id, session);
    this.railLists = pin
      ? prependPinnedInLists(this.railLists, session.id)
      : prependUnpinnedInLists(this.railLists, session.id);
  }

  bumpSession(sessionId: string): void {
    this.railLists = this.railLists.pinnedIds.includes(sessionId)
      ? prependPinnedInLists(this.railLists, sessionId)
      : prependUnpinnedInLists(this.railLists, sessionId);
  }

  /** A session with its agent's current fork flags and Home mark, as lists and the control API report it. */
  sessionPayload(session: ManagedSession): Session {
    const {
      resumePrompt: _resumePrompt, handoffPending: _handoffPending, pullRequestEdits: _pullRequestEdits,
      workflowRun, legacyAgentMode: _legacyAgentMode, autoContinue: _autoContinue, ...summary
    } = session;
    const snooze = withLiveSnoozeTitle(session.snooze, this.sessions);
    return {
      ...summary,
      ...(snooze && { snooze }),
      workflow: workflowProgress(session, this.sessions),
      ...(workflowRun?.approval && { question: workflowApprovalQuestion(workflowRun.workflow.name, workflowRun.approval) }),
      ...(session.sandbox ? { supportsFork: false, supportsForkAtMessage: false } : this.forkSupport.flags(session.agent)),
      ...(session.id === this.home ? { home: true } : {}),
    };
  }

  sessionListPayload(view: SessionView = this.mainView) {
    const map = (ids: string[]) =>
      ids
        .map((id) => this.sessions.get(id))
        .filter((session): session is Session => !!session)
        .map((session) => this.sessionPayload(session));
    return {
      pinned: map(this.railLists.pinnedIds),
      unpinned: map(this.railLists.unpinnedIds),
      activeTabId: view.activeTabId,
    };
  }

  emitSessions(): void {
    this.send("sessions:changed", this.sessionListPayload());
  }

  refreshPullRequests(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    return !!session && refreshSessionPullRequests(session, this.transcripts.get(sessionId) ?? []);
  }

  /** Push the in-memory transcript so the renderer cannot show a stale empty list. */
  pushTranscript(sessionId: string): void {
    if (this.refreshPullRequests(sessionId)) this.emitSessions();
    this.send("transcript:reset", {
      sessionId,
      turns: this.transcripts.get(sessionId) ?? [],
    });
  }

  readonly send = (...event: SessionEvent): void => {
    const [channel, payload] = event;
    this.window?.webContents.send(channel, payload);
    this.listeners.notify(...event);
  };
}
