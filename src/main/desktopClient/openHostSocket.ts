import { WebSocket } from "ws";
import type { HostAddress } from "./HostAddress";
import { hostSocket } from "./hostSocket";
import type { LinkRefusal } from "./linkFailure";

const CONNECT_TIMEOUT_MS = 10_000;
/** Answers to these keep the socket up; one missed round means it is gone, such as after sleep. */
const PING_MS = 15_000;

type Options = {
  path: "/desktop" | "/voice/phone";
  query: Record<string, string | null>;
  /** Called once, whether it ended or never opened. */
  onClosed: (reason: LinkRefusal) => void;
};

/** A WebSocket to another computer, let in by the token from its pairing link. */
export function openHostSocket(address: HostAddress, { path, query, onClosed }: Options): WebSocket {
  const url = new URL(`${address.secure ? "wss" : "ws"}://${address.host}:${address.port}${path}`);
  for (const [name, value] of Object.entries(query)) if (value !== null) url.searchParams.set(name, value);
  const ws = new WebSocket(url, {
    headers: { Authorization: `Bearer ${address.token}` },
    createConnection: hostSocket(address) as never,
    handshakeTimeout: CONNECT_TIMEOUT_MS,
    maxPayload: 0,
  });
  let reason: LinkRefusal = null;
  let answered = true;
  const ping = setInterval(() => {
    if (!answered) return ws.terminate();
    answered = false;
    if (ws.readyState === ws.OPEN) ws.ping();
  }, PING_MS);
  ws.on("pong", () => { answered = true; });
  ws.on("message", () => { answered = true; });
  ws.on("unexpected-response", (_request, response) => {
    reason = { status: response.statusCode ?? 0 };
    ws.terminate();
  });
  ws.on("error", (error) => { reason ??= { error }; });
  ws.on("close", () => {
    clearInterval(ping);
    onClosed(reason);
  });
  return ws;
}
