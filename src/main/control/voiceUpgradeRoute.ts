import type { IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";
import { WebSocketServer } from "ws";
import type { VoiceAgent } from "../voice/VoiceAgent";
import type { PhoneVoiceParams } from "../voice/PhoneVoiceLink";
import { allowedHost } from "./allowedHost";
import { allowedLanHost } from "./allowedLanHost";
import { bearerAuthorized } from "./bearerAuthorized";
import { viaTailscaleServe } from "./viaTailscaleServe";

const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 * 1024 });

type Context = {
  remoteToken: string;
  remoteEnabled: () => boolean;
  voice: VoiceAgent;
  /** True when served on the optional LAN listener (CoreS3). */
  lan?: boolean;
};

function refuse(socket: Duplex, status: number): void {
  socket.on("error", () => {});
  socket.end(`HTTP/1.1 ${status} Refused\r\nConnection: close\r\n\r\n`);
}

/**
 * The phone's direct-voice socket. Same gates as the HTTP routes: tailnet only with remote
 * access on (or the optional LAN listener), and the bearer token — in the Authorization header
 * or, for clients that can't set headers on a WebSocket (iOS, CoreS3), the `token` query parameter.
 */
export function handleVoiceUpgrade(req: IncomingMessage, socket: Duplex, head: Buffer, context: Context): void {
  const hostOk = context.lan ? allowedLanHost(req.headers.host) : allowedHost(req.headers.host);
  if (!hostOk) return refuse(socket, 403);
  if (req.headers["tailscale-funnel-request"]) return refuse(socket, 403);
  if (!context.lan && !context.remoteEnabled() && viaTailscaleServe(req)) return refuse(socket, 403);
  const url = new URL(req.url ?? "/", "http://localhost");
  if (url.pathname !== "/voice/phone") return refuse(socket, 404);
  const queryToken = url.searchParams.get("token");
  const authorized =
    bearerAuthorized(req.headers.authorization, context.remoteToken) ||
    (queryToken !== null && bearerAuthorized(`Bearer ${queryToken}`, context.remoteToken));
  if (!authorized) return refuse(socket, 401);
  const ackGain = Number(url.searchParams.get("ackGain") ?? 1);
  const params: PhoneVoiceParams = {
    sessionId: url.searchParams.get("sessionId") ?? undefined,
    resume: url.searchParams.get("resume") === "1",
    micPaused: url.searchParams.get("micPaused") === "1",
    ackGain: ackGain > 0 && ackGain <= 1 ? ackGain : 1,
  };
  try {
    wss.handleUpgrade(req, socket, head, (ws) => context.voice.phoneSocket(ws, params));
  } catch {
    refuse(socket, 500);
  }
}
