import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { basename } from "node:path";
import { Readable, Writable } from "node:stream";
import * as acp from "@agentclientprotocol/sdk/unstable";
import type { AgentKind } from "../../shared/agentKind";
import { errorMessage } from "../../shared/errorMessage";
import { AGENT_PRESETS } from "./presets";
import { resolveCursorCli } from "./resolveCursorCli";
import { spawnAgentProcess } from "./spawnAgentProcess";
import { drainAgentStream } from "./drainAgentStream";
import { piMcpEnv } from "./piMcpEnv";
import { promptSuggestionEnv } from "./promptSuggestionEnv";
import { shellEnv } from "../shellEnv/shellEnv";
import { parseSubagentNotification } from "./subagents/parseSubagentNotification";
import { rewriteExtensionUpdates } from "./rewriteExtensionUpdates";
import { AUTONOMOUS_TURN_UPDATE_METHOD } from "./autonomousTurnUpdateMethod";
import { parseAutonomousTurnUpdate } from "./parseAutonomousTurnUpdate";
import type { SubagentUpdate } from "./subagents/SubagentUpdate";
import { SUBAGENT_UPDATE_METHOD } from "./subagents/subagentUpdateMethod";

type ConnectAcpResult = {
  canLoad: boolean;
  canResume: boolean;
  initializationMeta: unknown;
  loginHint?: string;
};

export type ConnectHandlers = {
  agent: AgentKind;
  cwd: string;
  /** The session's MCP servers; Pi reads them from its process environment. */
  mcpServers: acp.McpServer[];
  quiet?: boolean;
  isDisposed: () => boolean;
  onConnect: (proc: ChildProcessWithoutNullStreams, connection: acp.ClientConnection) => void;
  onStatus: (status: "connecting" | "error", message?: string) => void;
  onPermission: (params: acp.RequestPermissionRequest) => Promise<acp.RequestPermissionResponse>;
  onAskQuestion: (
    params: unknown,
    signal: AbortSignal,
  ) => Promise<{ outcome: string } | Record<string, unknown>>;
  onTodosUpdated: () => void;
  onSessionUpdate: (sessionId: string, update: acp.SessionUpdate) => void;
  /** Draft ACP subagent lifecycle, sent on the session that started the subagent. */
  onSubagentUpdate: (sessionId: string, update: SubagentUpdate) => void;
  onAutonomousTurnUpdate: (update: NonNullable<ReturnType<typeof parseAutonomousTurnUpdate>>) => void;
  onProcessExit: (code: number | null) => void;
  onConnectionAbort: () => void;
  onForkSupport: (supported: boolean) => void;
  configureDelivery: (meta: unknown) => void;
};

/** Spawn the agent process, open an ACP client connection, and initialize. */
export async function connectAcpAgent(handlers: ConnectHandlers): Promise<ConnectAcpResult> {
  if (!handlers.quiet) handlers.onStatus("connecting");
  const preset = AGENT_PRESETS[handlers.agent];

  let proc: ChildProcessWithoutNullStreams;
  let cursorCli: Awaited<ReturnType<typeof resolveCursorCli>>;
  try {
    // Presets look up CLIs on the shell's PATH, so wait for it before reading them.
    const base = await shellEnv.get();
    if (handlers.agent === "cursor") {
      cursorCli = await resolveCursorCli(base.PATH ?? "");
      if (!cursorCli) throw new Error("Install Grok Build or the Cursor CLI to start this session.");
    }
    if (handlers.isDisposed()) throw new Error("Session closed");
    const env = {
      ...base,
      ...preset.env,
      ...promptSuggestionEnv(),
      ...piMcpEnv(handlers.agent, handlers.mcpServers),
    };
    proc = await spawnAgentProcess(cursorCli?.path ?? preset.command, preset.args, handlers.cwd, env);
  } catch (err) {
    const message = errorMessage(err);
    if (!handlers.isDisposed()) handlers.onStatus("error", message);
    throw new Error(message);
  }

  if (handlers.isDisposed()) {
    proc.kill();
    throw new Error("Session closed");
  }
  drainAgentStream(proc.stderr);

  proc.on("exit", (code) => {
    if (!handlers.isDisposed()) handlers.onProcessExit(code);
  });

  const input = Writable.toWeb(proc.stdin) as WritableStream<Uint8Array>;
  const output = Readable.toWeb(proc.stdout) as ReadableStream<Uint8Array>;
  const stream = rewriteExtensionUpdates(acp.ndJsonStream(input, output));

  const connection = acp
    .client({ name: "birdsong" })
    .onRequest(acp.methods.client.session.requestPermission, async (ctx) => {
      return handlers.onPermission(ctx.params);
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
        ...(preset.clientCapabilityMeta ? { _meta: preset.clientCapabilityMeta } : {}),
      },
      clientInfo: { name: "birdsong", version: "1.0.0" },
    });
  } catch (error) {
    connection.close();
    if (!proc.killed) proc.kill();
    throw error;
  }
  const caps = initialized.agentCapabilities;
  const canLoad = caps?.loadSession === true;
  const canResume = caps?.sessionCapabilities?.resume != null;
  handlers.onForkSupport(caps?.sessionCapabilities?.fork != null);
  // Steering support: the Claude and Codex adapters report it in `_meta`, Devin in `agentCapabilities._meta`.
  const initializationMeta = { ...caps?._meta, ...initialized._meta };
  handlers.configureDelivery(initializationMeta);

  // Grok can offer a cached login or an interactive browser sign-in. Only try the cached method.
  const authMethodId = cursorCli?.grokBuild ? "cached_token" : preset.authMethodId;
  if (authMethodId && initialized.authMethods?.some((method) => method.id === authMethodId)) {
    try {
      await agent.request(acp.methods.agent.authenticate, { methodId: authMethodId });
    } catch {
      // Auth is optional for some agents; avoid console.error (EPIPE under Electron).
    }
  }

  const loginHint = cursorCli
    ? `${cursorCli.grokBuild ? "Grok Build" : "Cursor"} is not signed in. Run \`${basename(cursorCli.path)} login\` in a terminal, then try again.`
    : undefined;
  return { canLoad, canResume, initializationMeta, loginHint };
}
