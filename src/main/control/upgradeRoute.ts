import type { IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";
import { WebSocketServer, type WebSocket } from "ws";
import type { DesktopConnections } from "../desktopHost/DesktopConnections";
import type { VoiceAgent } from "../voice/VoiceAgent";
import { webSocketChannel } from "../voice/webSocketChannel";
import type { PhoneVoiceParams } from "../voice/PhoneVoiceLink";
import { allowedHost } from "./allowedHost";
import { bearerAuthorized } from "./bearerAuthorized";
import { viaTailscaleServe } from "./viaTailscaleServe";

const voiceSockets = new WebSocketServer({ noServer: true, maxPayload: 1024 * 1024 });
/** Room for a pasted image as base64. Transcripts compress well, and may cross the internet. */
const desktopSockets = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 * 1024, perMessageDeflate: { threshold: 1024 } });

type Context = {
  remoteToken: string;
  remoteEnabled: () => boolean;
  voice: VoiceAgent;
  desktops: DesktopConnections;
};

function refuse(socket: Duplex, status: number): void {
  socket.on("error", () => {});
  socket.end(`HTTP/1.1 ${status} Refused\r\nConnection: close\r\n\r\n`);
}

/**
 * The WebSockets: `/voice/phone` for a phone's direct voice, and `/desktop` for a window on another computer. Same
 * gates as the HTTP routes: the tailnet only with remote access on, and the mobile token — in the Authorization
 * header or, for clients that can't set headers on a WebSocket (iOS), the `token` query parameter the pairing link
 * already carries.
 */
export function handleUpgrade(req: IncomingMessage, socket: Duplex, head: Buffer, context: Context): void {
  if (!allowedHost(req)) return refuse(socket, 403);
  if (req.headers["tailscale-funnel-request"]) return refuse(socket, 403);
  if (!context.remoteEnabled() && viaTailscaleServe(req)) return refuse(socket, 403);
  const url = new URL(req.url ?? "/", "http://localhost");
  if (url.pathname !== "/voice/phone" && url.pathname !== "/desktop") return refuse(socket, 404);
  const queryToken = url.searchParams.get("token");
  const authorized =
    bearerAuthorized(req.headers.authorization, context.remoteToken) ||
    (queryToken !== null && bearerAuthorized(`Bearer ${queryToken}`, context.remoteToken));
  if (!authorized) return refuse(socket, 401);
  if (url.pathname === "/desktop") {
    const sessionId = url.searchParams.get("sessionId") ?? undefined;
    const overTailscale = viaTailscaleServe(req);
    return upgrade(desktopSockets, (ws) => context.desktops.accept(ws, { sessionId, overTailscale }));
  }
  const ackGain = Number(url.searchParams.get("ackGain") ?? 1);
  const params: PhoneVoiceParams = {
    sessionId: url.searchParams.get("sessionId") ?? undefined,
    resume: url.searchParams.get("resume") === "1",
    micPaused: url.searchParams.get("micPaused") === "1",
    ackGain: ackGain > 0 && ackGain <= 1 ? ackGain : 1,
  };
  upgrade(voiceSockets, (ws) => context.voice.phoneSocket(webSocketChannel(ws), params));

  function upgrade(server: WebSocketServer, open: (ws: WebSocket) => void): void {
    try {
      server.handleUpgrade(req, socket, head, open);
    } catch {
      refuse(socket, 500);
    }
  }
}
