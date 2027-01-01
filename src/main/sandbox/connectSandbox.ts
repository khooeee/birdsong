import { randomInt, randomUUID } from "node:crypto";
import { PassThrough, Writable } from "node:stream";
import { setTimeout as delay } from "node:timers/promises";
import WebSocket from "ws";
import bridge from "../../../assets/sandbox/bridge.mjs?raw";
import type { AgentTransport } from "../acp/AgentTransport";
import { promptSuggestionEnv } from "../acp/promptSuggestionEnv";
import type { SandboxClient, SandboxSocketTarget } from "./SandboxClient";
import { sandboxMcp } from "./sandboxMcp";

/** Daytona preview WebSocket traffic does not reset its idle timer, so refresh it periodically while connected. */
const KEEP_ALIVE_MS = 120_000;

async function openSocket(target: SandboxSocketTarget, label: string, signal?: AbortSignal): Promise<WebSocket> {
  for (let attempt = 0; ; attempt++) {
    if (signal?.aborted) throw new Error("Session closed");
    const socket = new WebSocket(target.url, { headers: target.headers, handshakeTimeout: 8000, maxPayload: 8 << 20 });
    const opened = await new Promise<boolean>((resolve) => {
      socket.on("error", () => resolve(false));
      socket.once("open", () => resolve(true));
    });
    if (opened) return socket;
    if (attempt >= 5) throw new Error(`Could not connect to Claude in the ${label} sandbox.`);
    try {
      await delay(500, undefined, { signal });
    } catch {
      throw new Error("Session closed");
    }
  }
}

/** Start a fresh adapter against the same Claude history on each reconnect. */
export async function connectSandbox(
  api: SandboxClient,
  id: string,
  snooze: Parameters<typeof sandboxMcp>[1],
  mcpPort: number,
  signal?: AbortSignal,
): Promise<AgentTransport> {
  await api.wake?.(id, signal);
  const port = randomInt(30000, 60000);
  const path = "/" + randomUUID();
  const source = Buffer.from(bridge).toString("base64");
  const suggestions = promptSuggestionEnv().CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION;
  await api.exec(
    id,
    `cd ~/.birdsong && echo ${source} | base64 -d > bridge.mjs && ` +
      `CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION=${suggestions} exec node bridge.mjs ${port} ${path} ${mcpPort}`,
    { background: true, signal },
  );
  const target = await api.socketTarget(id, port, path);
  const socket = await openSocket(target, api.label, signal);
  const stdout = new PassThrough();
  const stdin = new Writable({
    write(chunk, _, done) { socket.send(chunk, { binary: true }, done); },
  });
  stdin.on("error", () => socket.terminate());
  let alive = true;
  const heartbeat = setInterval(() => {
    if (!alive) return socket.terminate();
    alive = false;
    socket.ping();
  }, 25_000);
  const keepAlive = api.keepAlive
    ? setInterval(() => { void api.keepAlive?.(id).catch(() => undefined); }, KEEP_ALIVE_MS)
    : null;
  socket.on("pong", () => { alive = true; });
  socket.on("close", () => {
    clearInterval(heartbeat);
    if (keepAlive) clearInterval(keepAlive);
    stdout.end();
    stdin.destroy();
  });
  socket.on("message", async (data, binary) => {
    if (binary) return stdout.write(data);
    try {
      const { id, message } = JSON.parse(data.toString());
      const reply = await sandboxMcp(message, snooze);
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ id, reply }));
    } catch {
      socket.terminate();
    }
  });
  return { stdin, stdout, kill: () => socket.terminate() };
}
