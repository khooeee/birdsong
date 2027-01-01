import { sandboxAgent } from "../agent37/sandboxAgent";
import { agentTurns } from "../../shared/agentTurns";
import { turnsSinceHandoff } from "../handoff/turnsSinceHandoff";
import type { AgentKind } from "../../shared/agentKind";
import type { Session } from "../../shared/session";
import { availableAgents } from "../acp/availableAgents";
import { getAppSettings } from "../appSettings";
import { AcpSession } from "../acp/session";
import type { SessionCallbacks } from "../acp/SessionCallbacks";
import { buildSessionCallbacks } from "./buildSessionCallbacks";
import { newSessionId } from "./newSessionId";
import type { SessionState } from "./SessionState";
import type { SessionPersistence } from "./SessionPersistence";
import type { SessionHydration } from "./SessionHydration";
import type { UsageLimits } from "./UsageLimits";
import { dropUnopenedAgent } from "./dropUnopenedAgent";
import { recordTurn } from "./recordTurn";
import { recordSubagentTurn } from "./recordSubagentTurn";
import { removeTurn } from "./removeTurn";
import { setSessionStatus } from "./setSessionStatus";
import { setSessionUnread } from "./setSessionUnread";
import { warmCallbacks } from "./warmCallbacks";
import { NewSessionDraft } from "./NewSessionDraft";
import { takeHandoffBrief } from "../handoff/takeHandoffBrief";
import { takeTodo } from "./takeTodo";
import type { AgentWorktrees } from "../workingFolders/AgentWorktrees";
import { withTelemetry } from "../telemetry/withTelemetry";
import { isSnoozeFixing } from "./isSnoozeFixing";

/** Starts, attaches and pre-warms ACP agent connections for sessions. */
export class SessionAgents {
  readonly draft: NewSessionDraft;
  private warmCwd = "";
  private readonly briefsInFlight = new Set<string>();

  constructor(
    private readonly state: SessionState,
    private readonly persistence: SessionPersistence,
    private readonly hydration: SessionHydration,
    private readonly usageLimits: UsageLimits,
    private readonly worktrees: AgentWorktrees,
    private readonly snooze: (id: string, inputs: Record<string, unknown>) => Promise<unknown>,
  ) {
    this.draft = new NewSessionDraft(
      state.warm,
      (agent, cwd, mcpServersOff) => this.openWarm(agent, cwd, mcpServersOff),
      state.send,
    );
  }

  /** Return a connected agent for the session, attaching or starting one if needed. */
  async ensureSession(session: Session, options?: { quiet?: boolean; duringHandoff?: boolean }): Promise<AcpSession> {
    const { state } = this;
    state.idleAgents.keep(session.id);
    if (!(await this.hydration.ensure(session.id))) throw new Error("No session");
    const managed = state.sessions.get(session.id);
    if (!options?.duringHandoff && state.switchingAgents.has(session.id)) {
      throw new Error("The session is switching agents");
    }
    let acp = state.agents.get(session.id);
    if (acp?.connectionClosed) {
      // Dead agent process: drop it so the agent session resumes on a fresh one below.
      void acp.dispose().catch(() => undefined);
      acp = undefined;
    }
    if (!acp) {
      acp = this.openSession(session);
      state.agents.set(session.id, acp);
    }
    const priorAgentSessionId = session.agentSessionId;
    if (acp.sessionId) await acp.start();
    else {
      session.slashCommands = undefined;
      session.promptSuggestion = undefined;
      state.emitSessions();
      if (priorAgentSessionId) {
        const choice = managed?.legacyAgentMode;
        await acp.attachExisting(priorAgentSessionId, {
          quiet: options?.quiet,
          legacyMode: managed && choice ? {
            choice,
            forget: () => {
              managed.legacyAgentMode = undefined;
              this.persistence.queuePersist();
            },
          } : undefined,
        });
      } else {
        // A handoff opening a fresh agent session uses the same preferences as the New Session dialog.
        // Not the speed: a switch can happen by itself (Auto continue), and must not start spending faster.
        const preferredConfig = managed?.handoffPending && !session.modelConfig
          ? { ...getAppSettings().lastAgentConfig?.[session.agent], speedValue: undefined }
          : undefined;
        await acp.start({ preferredConfig });
      }
    }
    if (state.agents.get(session.id) !== acp) throw new Error("The agent connection changed");
    if (acp.sessionId !== priorAgentSessionId) {
      session.agentSessionId = acp.sessionId;
      if (managed) managed.legacyAgentMode = undefined;
      state.emitSessions();
      this.persistence.queuePersist();
    }
    return acp;
  }

  openSession(session: Session): AcpSession {
    const callbacks = this.callbacksFor(session);
    const sandbox = session.sandbox && sandboxAgent(session.sandbox, (inputs) => this.snooze(session.id, inputs), () => {
      this.state.emitSessions();
      this.persistence.queuePersist();
    });
    const acp = new AcpSession(session.id, session.agent, session.cwd, callbacks, session, sandbox);
    const turns = this.state.transcripts.get(session.id);
    if (turns?.length) acp.restoreTurns(agentTurns(turnsSinceHandoff(turns)));
    return acp;
  }

  /**
   * Keep a started session ready in `cwd` for the last agent New Session used, if it is installed.
   * Only that one: each warm agent is an idle process, and other agents start when picked.
   */
  ensureWarm(cwd: string): void {
    this.warmCwd = cwd;
    void availableAgents().then((agents) => {
      const agent = getAppSettings().lastAgent;
      const openers = new Map<string, () => AcpSession>();
      if (agents.includes(agent)) openers.set(agent, () => this.openWarm(agent, cwd));
      this.state.warm.ensure(cwd, openers);
    });
  }

  /** Replace warm sessions, which connected with the previous MCP servers. */
  restartWarm(): void {
    this.state.warm.clear();
    this.ensureWarm(this.warmCwd);
  }

  /** A claimed warm session keeps this id, which its MCP server URL names. Warm ones leave out the last choices. */
  private openWarm(agent: AgentKind, cwd: string, mcpServersOff = getAppSettings().lastMcpServersOff): AcpSession {
    const callbacks: SessionCallbacks = {
      ...warmCallbacks,
      onForkSupport: (supported) => this.noteForkSupport(agent, supported),
      onSteeringSupport: (supported) => this.noteSteeringSupport(agent, supported),
    };
    return new AcpSession(newSessionId(), agent, cwd, callbacks, { mcpServersOff });
  }

  refreshCommandsIfNeeded(sessionId: string): void {
    const session = this.state.sessions.get(sessionId);
    if (!session || session.sandbox || !session.agentSessionId || this.state.switchingAgents.has(sessionId)) return;
    void this.refreshCommands(session).catch(() => undefined);
  }

  callbacksFor(session: Session): SessionCallbacks {
    const { state, persistence } = this;
    return withTelemetry(session, buildSessionCallbacks({
      session,
      send: state.send,
      handleTurn: (sessionId, turn) => recordTurn(state, sessionId, turn),
      handleSubagentTurn: (sessionId, subagentId, turn) =>
        recordSubagentTurn(state, sessionId, subagentId, turn),
      removeTurn: (sessionId, turnId) => removeTurn(state, sessionId, turnId),
      setStatus: (sessionId, status, error) => setSessionStatus(state, sessionId, status, error),
      noteUnread: (sessionId) => {
        if (!state.isShown(sessionId)) setSessionUnread({ state, persistence }, sessionId, true);
      },
      isQuietTurn: (sessionId) => {
        const live = state.sessions.get(sessionId);
        return !!live && isSnoozeFixing(live);
      },
      emitSessions: () => state.emitSessions(),
      noteForkSupport: (agent, supported) => this.noteForkSupport(agent, supported),
      noteSteeringSupport: (agent, supported) => this.noteSteeringSupport(agent, supported),
      queuePersist: () => persistence.queuePersist(),
      usageLimitReached: (session, resetAt, retryPrompt) => this.usageLimits.reached(session, resetAt, retryPrompt),
      agentWorked: (agent) => this.usageLimits.worked(agent),
      cancelResume: (sessionId) => this.usageLimits.cancel(sessionId),
      observer: () => state.observer,
      takePromptContext: (sessionId) => this.takePromptContext(sessionId),
      noteBackgroundTasks: (session, tasks) => state.backgroundTasks.note(session, tasks),
      noteToolCall: (session, tool) => { if (!session.sandbox) this.worktrees.note(session, tool); },
    }));
  }

  /** A todo's first message, the brief after Continue with until the new agent has had it, and the user's `!` commands since the last prompt. */
  private takePromptContext(sessionId: string): ReturnType<NonNullable<SessionCallbacks["takePromptContext"]>> {
    const { state } = this;
    const session = state.sessions.get(sessionId);
    const brief = session ? takeHandoffBrief(session, state.transcripts.get(sessionId) ?? [], this.briefsInFlight) : null;
    const todo = takeTodo(state, sessionId);
    const text = [brief?.text, state.shells.takeUnseen(sessionId)].filter(Boolean).join("\n\n");
    if (!text && !todo) return null;
    return {
      text,
      todo: todo?.text,
      settle: brief || todo ? ((delivered) => {
        todo?.settle(delivered);
        const briefed = brief?.settle(delivered, state.transcripts.get(sessionId) ?? []);
        if (todo || briefed) this.persistence.queuePersist();
      }) : undefined,
    };
  }

  private noteForkSupport(agent: AgentKind, supported: boolean): void {
    if (this.state.forkSupport.record(agent, supported)) this.state.emitSessions();
  }

  private noteSteeringSupport(agent: AgentKind, supported: boolean): void {
    if (this.state.steeringSupport.record(agent, supported)) this.persistence.queuePersist();
  }

  async disposeAll(): Promise<void> {
    await this.draft.dispose();
    await this.state.warm.dispose();
    for (const agent of this.state.agents.values()) await agent.dispose();
  }

  private async refreshCommands(session: Session): Promise<void> {
    try {
      await Promise.race([
        this.ensureSession(session, { quiet: true }),
        new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error("Timed out refreshing slash commands")), 45_000);
        }),
      ]);
    } catch (error) {
      await dropUnopenedAgent(this.state, session.id);
      throw error;
    }
  }
}
