import type { AgentTransport } from "./AgentTransport";
import { Readable, Writable } from "node:stream";
import * as acp from "@agentclientprotocol/sdk/unstable";
import type { AgentKind } from "../../shared/agentKind";
import { errorMessage } from "../../shared/errorMessage";
import { getAppSettings } from "../appSettings";
import { AGENT_PRESETS } from "./presets";
import { findGrokBuild } from "./findGrokBuild";
import { spawnAgentProcess } from "./spawnAgentProcess";
import { drainAgentStream } from "./drainAgentStream";
import { piExtensionEnv } from "./piExtensionEnv";
import { promptSuggestionEnv } from "./promptSuggestionEnv";
import { shellEnv } from "../shellEnv/shellEnv";
import { parseSubagentNotification } from "./subagents/parseSubagentNotification";
import { rewriteExtensionUpdates } from "./rewriteExtensionUpdates";
import { AUTONOMOUS_TURN_UPDATE_METHOD } from "./autonomousTurnUpdateMethod";
import { parseAutonomousTurnUpdate } from "./parseAutonomousTurnUpdate";
import type { BackgroundTaskUpdate } from "./backgroundTasks/BackgroundTaskUpdate";
import { ASYNC_TASK_UPDATE_METHOD } from "./backgroundTasks/asyncTaskUpdateMethod";
import { parseAsyncTaskNotification } from "./backgroundTasks/parseAsyncTaskNotification";
import { parseGrokTaskNotification } from "./backgroundTasks/parseGrokTaskNotification";
import type { SubagentUpdate } from "./subagents/SubagentUpdate";
import { SUBAGENT_UPDATE_METHOD } from "./subagents/subagentUpdateMethod";

/** What an agent said it can do when it connected. */
export type ConnectedAgent = {
  canLoad: boolean;
  canResume: boolean;
  initializationMeta: unknown;
};

export type ConnectHandlers = {
  agent: AgentKind;
  cwd: string;
  /** The session's MCP servers; Pi reads them from its process environment. */
  mcpServers: acp.McpServer[];
  quiet?: boolean;
  sandbox?: () => Promise<AgentTransport>;
  isDisposed: () => boolean;
  onConnect: (proc: AgentTransport, connection: acp.ClientConnection) => void;
  onStatus: (status: "connecting" | "error", message?: string) => void;
  onPermission: (params: acp.RequestPermissionRequest, signal: AbortSignal) => Promise<acp.RequestPermissionResponse>;
  /** Grok's own question request, sent whatever the client advertises. */
  onAskQuestion: (params: unknown, signal: AbortSignal) => Promise<Record<string, unknown>>;
  /** A form the agent or one of its MCP servers asks the user to fill in; sent only while agent questions are on. */
  onElicitation: (params: acp.CreateElicitationRequest, signal: AbortSignal) => Promise<acp.CreateElicitationResponse>;
  onTodosUpdated: () => void;
  onSessionUpdate: (sessionId: string, update: acp.SessionUpdate) => void;
  /** Draft ACP subagent lifecycle, sent on the session that started the subagent. */
  onSubagentUpdate: (sessionId: string, update: SubagentUpdate) => void;
  onAutonomousTurnUpdate: (update: NonNullable<ReturnType<typeof parseAutonomousTurnUpdate>>) => void;
  /** A command the agent runs in the background started, ended or has output. */
  onBackgroundTaskUpdate: (sessionId: string, update: BackgroundTaskUpdate) => void;
  onProcessExit: (code: number | null) => void;
  onConnectionAbort: () => void;
  onForkSupport: (supported: boolean) => void;
  configureDelivery: (meta: unknown) => void;
};

/** Spawn the agent process, open an ACP client connection, and initialize. */
export async function connectAcpAgent(handlers: ConnectHandlers): Promise<ConnectedAgent> {
  if (!handlers.quiet) handlers.onStatus("connecting");
  const preset = AGENT_PRESETS[handlers.agent];

  let proc: AgentTransport;
  try {
    proc = await (handlers.sandbox ? handlers.sandbox() : startLocalAgent(handlers));
  } catch (err) {
    const message = errorMessage(err);
    if (!handlers.isDisposed()) handlers.onStatus("error", message);
    throw new Error(message);
  }

  if (handlers.isDisposed()) {
    proc.kill();
    throw new Error("Session closed");
  }
  const input = Writable.toWeb(proc.stdin) as WritableStream<Uint8Array>;
  const output = Readable.toWeb(proc.stdout) as ReadableStream<Uint8Array>;
  const stream = rewriteExtensionUpdates(acp.ndJsonStream(input, output));

  const onBackgroundTask = ({ params }: { params: ReturnType<typeof parseAsyncTaskNotification> }) => {
    if (params) handlers.onBackgroundTaskUpdate(params.sessionId, params.update);
  };

  const connection = acp
    .client({ name: "birdsong" })
    .onRequest(acp.methods.client.session.requestPermission, async (ctx) => {
      return handlers.onPermission(ctx.params, ctx.signal);
    })
    .onRequest(acp.methods.client.elicitation.create, async (ctx) => {
      return handlers.onElicitation(ctx.params, ctx.signal);
    })
    .onRequest("cursor/ask_question", (params: unknown) => params as Record<string, unknown>, async (ctx) => {
      return handlers.onAskQuestion(ctx.params, ctx.signal);
    })
    .onNotification("cursor/update_todos", (params: unknown) => params, async () => {
      handlers.onTodosUpdated();
    })
    .onNotification(acp.methods.client.session.update, (ctx) => {
      handlers.onSessionUpdate(ctx.params.sessionId, ctx.params.update);
    })
    .onNotification(SUBAGENT_UPDATE_METHOD, parseSubagentNotification, (ctx) => {
      if (ctx.params) handlers.onSubagentUpdate(ctx.params.sessionId, ctx.params.update);
    })
    .onNotification(AUTONOMOUS_TURN_UPDATE_METHOD, parseAutonomousTurnUpdate, (ctx) => {
      if (ctx.params) handlers.onAutonomousTurnUpdate(ctx.params);
    })
    .onNotification(ASYNC_TASK_UPDATE_METHOD, parseAsyncTaskNotification, onBackgroundTask)
    .onNotification("_x.ai/task_backgrounded", parseGrokTaskNotification, onBackgroundTask)
    .onNotification("_x.ai/task_completed", parseGrokTaskNotification, onBackgroundTask)
    .connect(stream);

  // Keep the handles available for disposal while initialize or authenticate is pending.
  handlers.onConnect(proc, connection);

  connection.signal?.addEventListener("abort", () => {
    handlers.onConnectionAbort();
  }, { once: true });

  const agent = connection.agent;
  let initialized: acp.InitializeResponse;
  try {
    initialized = await agent.request(acp.methods.agent.initialize, {
      protocolVersion: acp.PROTOCOL_VERSION,
      clientCapabilities: {
        // No adapter routes its file tools through the client; agents read and write files themselves.
        fs: { readTextFile: false, writeTextFile: false },
        terminal: false,
        // Agents ask the user only when the client renders forms; Claude and Codex otherwise turn their question tools off.
        ...(getAppSettings().agentQuestions ? { elicitation: { form: {} } } : {}),
        ...(preset.sessionNotices ? { session: { notices: {} } } : {}),
        ...(preset.clientCapabilityMeta ? { _meta: preset.clientCapabilityMeta } : {}),
      },
      clientInfo: { name: "birdsong", version: "1.0.0" },
    });
  } catch (error) {
    connection.close();
    proc.kill();
    throw error;
  }
  const caps = initialized.agentCapabilities;
  const canLoad = caps?.loadSession === true;
  const canResume = caps?.sessionCapabilities?.resume != null;
  handlers.onForkSupport(caps?.sessionCapabilities?.fork != null);
  // Copilot, Claude and Codex report steering in `_meta`, Devin in `agentCapabilities._meta`.
  const initializationMeta = { ...caps?._meta, ...initialized._meta };
  handlers.configureDelivery(initializationMeta);

  const authMethodId = preset.authMethodId;
  if (authMethodId && initialized.authMethods?.some((method) => method.id === authMethodId)) {
    try {
      await agent.request(acp.methods.agent.authenticate, { methodId: authMethodId });
    } catch {
      // Auth is optional for some agents; avoid console.error (EPIPE under Electron).
    }
  }

  return { canLoad, canResume, initializationMeta };
}

async function startLocalAgent(handlers: ConnectHandlers): Promise<AgentTransport> {
  const preset = AGENT_PRESETS[handlers.agent];
  // Presets look up CLIs on the shell's PATH, so wait for it before reading them.
  const base = await shellEnv.get();
  const command = handlers.agent === "grok" ? await findGrokBuild(base.PATH ?? "") : preset.command;
  if (!command) throw new Error("Install the Grok Build 2.x CLI to start this session.");
  if (handlers.isDisposed()) throw new Error("Session closed");
  const env = {
    ...base,
    ...preset.env,
    ...promptSuggestionEnv(),
    ...piExtensionEnv(handlers.agent, handlers.mcpServers),
  };
  const proc = await spawnAgentProcess(command, preset.args, handlers.cwd, env);
  drainAgentStream(proc.stderr);
  proc.on("exit", (code) => {
    if (!handlers.isDisposed()) handlers.onProcessExit(code);
  });
  return proc;
}
