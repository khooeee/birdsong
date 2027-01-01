import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { sandboxAgent } from "../agent37/sandboxAgent";
import type { AgentKind } from "../../shared/agentKind";
import type { Session, SessionModelConfig, SlashCommand } from "../../shared/session";
import { listenerSet } from "../../shared/listenerSet";
import type { TranscriptTurn } from "../../shared/transcript";
import type { SessionCallbacks } from "./SessionCallbacks";
import { forkAcpSession } from "./forkAcpSession";
import { resumeAcpSession } from "./resumeAcpSession";
import type { AirForkPoint } from "./airForkPoint";
import { sessionRoutes } from "./sessionRoutes";
import { attachAcpSession } from "./attachAcpSession";
import { createAcpSession } from "./createAcpSession";
import { SharedAgentConnection } from "./SharedAgentConnection";
import type { AttachOptions } from "./AttachOptions";
import { restoreForkConfig } from "./restoreForkConfig";
import { restoreSessionConfig } from "./restoreSessionConfig";
import type { SessionConfigOptions } from "./SessionConfigOptions";
import { sessionConnectionHandlers } from "./sessionConnectionHandlers";
import { includesBirdsongServer } from "../mcp/includesBirdsongServer";
import { sessionMcpServers } from "../mcp/sessionMcpServers";
import { sessionPipeline } from "./sessionPipeline";
import { withLoginHint } from "./withLoginHint";
import { withOutdatedCliHint } from "../agentHealth/withOutdatedCliHint";

export class AcpSession extends SharedAgentConnection {
  sessionId: string | null = null;
  /** Model, effort and other agent config options. */
  readonly config: SessionConfigOptions;
  /** MCP servers this session leaves out, by name. */
  readonly mcpServersOff: readonly string[];

  private canLoad = false;
  private canResume = false;
  private hasBirdsongTools = false;
  private initializationMeta: unknown;
  private readonly pipeline: ReturnType<typeof sessionPipeline>;
  private disposed = false;
  private commandListeners = listenerSet<[commands: readonly SlashCommand[]]>();
  /** When false, session updates are not mirrored to the transcript (load/resume replay). */
  private mirrorUpdates = true;
  private starting: Promise<void> | null = null;

  constructor(
    readonly id: string,
    readonly agent: AgentKind,
    readonly cwd: string,
    private cb: SessionCallbacks,
    saved: Pick<Session, "modelConfig" | "mcpServersOff"> = {},
    private readonly sandbox?: ReturnType<typeof sandboxAgent>,
  ) {
    super();
    this.mcpServersOff = saved.mcpServersOff ?? [];
    this.pipeline = sessionPipeline({
      id,
      agent,
      cwd,
      modelConfig: saved.modelConfig,
      remote: !!sandbox,
      owner: this,
      sessionCallbacks: () => this.cb,
      callbacks: () => this.callbacks(),
      connection: () => this.connection,
      sessionId: () => this.sessionId,
      isDisposed: () => this.disposed,
      hasBirdsongTools: () => this.hasBirdsongTools,
      slashCommands: () => this.pipeline.updates.availableCommands,
      showUpdates: () => { this.mirrorUpdates = true; },
      renewSession: () => {
        this.clearSessionId();
        return this.startOnce(() => this.createAgentSession());
      },
      mirroring: () => this.mirrorUpdates,
      setMirrorUpdates: (value) => { this.mirrorUpdates = value; },
    });
    this.config = this.pipeline.config;
  }

  /** Current slash commands, plus later `available_commands_update`s. Replays immediately. */
  watchSlashCommands(listener: (commands: readonly SlashCommand[]) => void): () => void {
    const unsubscribe = this.commandListeners.subscribe(listener);
    listener([...this.pipeline.updates.availableCommands]);
    return unsubscribe;
  }

  /** Replace in-memory turns after hydrate/fork (does not emit). */
  restoreTurns(turns: TranscriptTurn[]): void {
    this.pipeline.turns.restore(turns);
  }

  /** Rebind callbacks after claiming from the warm pool; the session keeps its id. */
  adopt(cb: SessionCallbacks): void {
    this.cb = cb;
    // Steering support was reported to the warm no-op callbacks; replay it to the new owner.
    this.pipeline.runner.configureDelivery(this.initializationMeta);
    this.config.replay();
    this.cb.onAvailableCommands([...this.pipeline.updates.availableCommands]);
  }

  start(options?: { quiet?: boolean; preferredConfig?: SessionModelConfig }): Promise<void> {
    return this.startOnce(async () => {
      await this.connectAgent(await this.servers(), options);
      await this.createAgentSession(this.config.snapshot(), options?.preferredConfig);
    });
  }

  /** Reopen a persisted session via load or resume. */
  attachExisting(sessionId: string, options?: AttachOptions): Promise<void> {
    return this.startOnce(() => this.attachSession(sessionId, options));
  }

  /** Concurrent start/attach calls share one in-flight connect. */
  private startOnce(run: () => Promise<void>): Promise<void> {
    if (this.starting) return this.starting;
    if (this.sessionId) return Promise.resolve();
    this.starting = run()
      .catch(async (error: unknown) => {
        if (this.disposed || this.sandbox) throw error;
        throw withLoginHint(this.agent, await withOutdatedCliHint(this.agent, error));
      })
      .finally(() => { this.starting = null; });
    return this.starting;
  }

  private async servers() {
    return this.sandbox?.servers ?? sessionMcpServers(this.id, this.agent, this.mcpServersOff);
  }

  /** Allocate a new agent session on the current connection. */
  private async createAgentSession(
    config = this.config.snapshot(),
    preferredConfig?: SessionModelConfig,
  ): Promise<void> {
    const mcpServers = await this.servers();
    if (this.disposed || !this.connection) throw new Error("Session closed");
    this.pipeline.runner.markIdle();
    const session = await createAcpSession(this.connection, this.cwd, mcpServers);
    if (this.disposed) throw new Error("Session closed");
    this.hasBirdsongTools = includesBirdsongServer(mcpServers);
    this.setSessionId(session.sessionId);
    await this.finishOpening(session.configOptions, config, { preferredConfig });
  }

  private async attachSession(sessionId: string, options?: AttachOptions): Promise<void> {
    const config = this.config.snapshot();
    const mcpServers = await this.servers();
    await this.connectAgent(mcpServers, options);
    await attachAcpSession({
      connection: this.connection,
      canLoad: this.canLoad,
      canResume: this.canResume,
      resumesWithoutReplay: this.agent === "claude",
      cwd: this.cwd,
      mcpServers,
      turnCount: () => this.pipeline.turns.count,
      setMirrorUpdates: (value) => { this.mirrorUpdates = value; },
      markIdle: () => this.pipeline.runner.markIdle(),
      setSessionId: (id) => this.setSessionId(id),
      clearSessionId: () => this.clearSessionId(),
      resetOutput: () => this.pipeline.output.reset(),
      onAttached: (configOptions) => this.finishOpening(configOptions, config, options),
      createAgentSession: () => this.createAgentSession(config),
    }, sessionId);
  }

  private async finishOpening(
    options: acp.SessionConfigOption[] | null | undefined,
    config: SessionModelConfig | null,
    extra: AttachOptions & { preferredConfig?: SessionModelConfig } = {},
  ): Promise<void> {
    await restoreSessionConfig(this.config, options, config, extra);
    this.pipeline.runner.reportReady();
  }

  /** Fork on this connection and return a sibling session sharing the agent process. */
  async forkSibling(id: string, cb: SessionCallbacks, forkPoint?: AirForkPoint, turns?: TranscriptTurn[]): Promise<AcpSession> {
    if (this.sandbox) throw new Error("Sandbox sessions cannot be forked.");
    // The fork's own MCP servers: they name its new Birdsong session id.
    const mcpServers = await sessionMcpServers(id, this.agent, this.mcpServersOff);
    if (!this.connection || !this.sessionId || this.disposed) throw new Error("Session not ready to fork");
    const forked = await forkAcpSession(this.connection, this.sessionId, this.cwd, forkPoint, mcpServers);
    const child = new AcpSession(id, this.agent, this.cwd, cb, { mcpServersOff: [...this.mcpServersOff] });
    if (turns) child.restoreTurns(turns);
    child.hasBirdsongTools = includesBirdsongServer(mcpServers);
    child.pipeline.updates.availableCommands = this.pipeline.updates.availableCommands;
    child.cb.onAvailableCommands([...child.pipeline.updates.availableCommands]);
    this.shareConnectionWith(child);
    child.setSessionId(forked.sessionId);
    child.initializationMeta = this.initializationMeta;
    child.canLoad = this.canLoad;
    child.canResume = this.canResume;
    child.pipeline.runner.configureDelivery(this.initializationMeta);
    // The fork's session record already copies the parent's model/effort; only report what differs.
    child.config.inherit(this.config);
    child.config.note(forked.configOptions);
    try {
      // Fork only allocates a session id. Codex and Claude need resume before
      // prompts/updates work on the forked id.
      if (this.agent === "codex" || this.agent === "claude") {
        if (!child.connection) throw new Error("Session closed while forking");
        // Claude's v1 resume sends live updates only. Codex can replay history.
        child.mirrorUpdates = this.agent === "claude";
        const resumed = await resumeAcpSession(child.connection, forked.sessionId, this.cwd, mcpServers);
        child.config.note(resumed.configOptions);
      }
    } catch (error) {
      await child.dispose();
      throw error;
    }
    await restoreForkConfig(child.config, this.config.snapshot());
    child.pipeline.runner.reportReady();
    return child;
  }

  private callbacks(): SessionCallbacks {
    return {
      ...this.cb,
      onAvailableCommands: (commands) => {
        this.cb.onAvailableCommands(commands);
        this.commandListeners.notify(commands);
      },
    };
  }

  private setSessionId(sessionId: string): void {
    this.clearSessionId();
    this.sessionId = sessionId;
    sessionRoutes.register(sessionId, this);
  }

  private clearSessionId(): void {
    sessionRoutes.unregister(this.sessionId);
    this.sessionId = null;
  }

  private async connectAgent(mcpServers: acp.McpServer[], options?: { quiet?: boolean }): Promise<void> {
    const { connectAcpAgent } = await import("./connectAcpAgent");
    const result = await connectAcpAgent({
      agent: this.agent,
      cwd: this.cwd,
      mcpServers,
      quiet: options?.quiet,
      sandbox: this.sandbox?.connect,
      onConnect: (proc, connection) => {
        this.proc = proc;
        this.connection = connection;
      },
      ...sessionConnectionHandlers({
        callbacks: () => this.cb,
        runner: this.pipeline.runner,
        isDisposed: () => this.disposed,
        noteSystem: this.pipeline.noteSystem,
        finishPending: this.pipeline.finishPending,
        closeConnection: () => this.connection?.close(),
        endSharedWork: (error) => {
          this.pipeline.backgroundTasks.endAll();
          for (const sibling of sessionRoutes.siblingsOf(this)) {
            sibling.pipeline.backgroundTasks.endAll();
            if (sibling.pipeline.runner.interruptAutonomousTurn()) sibling.cb.onStatus("error", error);
          }
        },
        pipelineFor: (sessionId) => this.pipelineFor(sessionId),
      }),
    });
    if (this.disposed) throw new Error("Session closed");
    this.hasBirdsongTools = includesBirdsongServer(mcpServers);
    this.canLoad = result.canLoad;
    this.canResume = result.canResume;
    this.initializationMeta = result.initializationMeta;
  }

  /** Fork siblings share this connection, so an update or a permission request may belong to another AcpSession. */
  private pipelineFor(sessionId: string): ReturnType<typeof sessionPipeline> | null {
    const target = sessionRoutes.forUpdate(sessionId, this);
    return target.disposed ? null : target.pipeline;
  }

  /** True when the next prompt can reopen it with its history: not opening, no work outliving the turn, and load or resume. */
  get canStopWhenIdle(): boolean {
    return !this.starting && !this.pipeline.worksInBackground() && (this.canLoad || this.canResume);
  }

  /** Waits for the turn to finish unless `{ wait: false }`; returns the turn id. `queue` never steers a running turn. */
  prompt(text: string, options?: { wait?: boolean; messageId?: string; queue?: boolean }): Promise<string> {
    this.pipeline.backgroundTasks.clearFinished();
    return this.pipeline.runner.prompt(text, options);
  }

  cancel(): Promise<void> {
    return this.pipeline.runner.cancel();
  }

  /** The user's reply to a waiting question; false when it is gone or the reply does not fit it. */
  answerQuestion(requestId: string, reply: unknown): boolean {
    return this.pipeline.questions.answer(requestId, reply);
  }

  /** The user sent a message instead of answering: skip the questions waiting for them. */
  skipQuestions(): void {
    this.pipeline.questions.skipAll();
  }

  answerPermission(requestId: string, optionId: string): boolean {
    return this.pipeline.permissions.answer(requestId, optionId);
  }

  async dispose(): Promise<void> {
    if (this.disposed) return;
    this.pipeline.finishPending("interrupted");
    this.disposed = true;
    this.sandbox?.stop();
    this.pipeline.runner.dispose();
    this.pipeline.updates.dispose();
    this.clearSessionId();
    this.releaseConnection();
  }
}
