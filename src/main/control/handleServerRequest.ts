import type { IncomingMessage, ServerResponse } from "node:http";
import type { SessionManager } from "../sessions/SessionManager";
import type { RemoteEventHub } from "../remote/RemoteEventHub";
import type { VoiceAgent } from "../voice/VoiceAgent";
import type { PushDevices } from "../push/PushDevices";
import type { LiveActivityTokens } from "../push/LiveActivityTokens";
import { handleMcpRequest } from "../mcp/handleMcpRequest";
import { handleDeviceRequest } from "../push/handleDeviceRequest";
import { handleLiveActivityRequest } from "../push/handleLiveActivityRequest";
import { allowedHost } from "./allowedHost";
import { allowedLanHost } from "./allowedLanHost";
import { bearerAuthorized } from "./bearerAuthorized";
import { handleControlRequest } from "./controlRoutes";
import { handleFindRequest } from "./findRoutes";
import { handleOpenFiles } from "./openFilesRoute";
import { requestAuthorized } from "./requestAuthorized";
import { sendJson } from "./sendJson";
import { viaTailscaleServe } from "./viaTailscaleServe";
import { handleVoiceRequest } from "./voiceRoutes";

type ServerContext = {
  /** control.json scripts' token; refused over Tailscale. */
  localToken: string;
  /** The iOS app's token. */
  remoteToken: string;
  baseUrl: string;
  sessions: SessionManager;
  hub: RemoteEventHub;
  voice: VoiceAgent;
  openFiles: (paths: string[]) => void;
  devices: PushDevices;
  /** Live Activity push tokens registered by the iOS app, and a nudge to push a session's state to a new one. */
  liveActivityTokens: LiveActivityTokens;
  refreshLiveActivity: (sessionId: string) => void;
  remoteEnabled: () => boolean;
  /** True when served on the optional LAN listener (CoreS3). */
  lan?: boolean;
};

/**
 * Refuse unexpected Host headers, Tailscale Funnel (the public internet), and Tailscale traffic unless remote
 * access is on; MCP, event streams and the phone's voice routes here, everything else is the control API.
 */
export async function handleServerRequest(
  req: IncomingMessage,
  res: ServerResponse,
  { localToken, remoteToken, baseUrl, sessions, hub, voice, openFiles, devices, liveActivityTokens, refreshLiveActivity, remoteEnabled, lan = false }: ServerContext,
): Promise<void> {
  if (!(lan ? allowedLanHost(req.headers.host) : allowedHost(req.headers.host))) {
    return sendJson(res, 403, { error: "Unexpected Host header" });
  }
  // Serve sets this on Funnel traffic and strips any copy a client sends.
  if (req.headers["tailscale-funnel-request"]) {
    return sendJson(res, 403, { error: "Birdsong refuses Tailscale Funnel. Use tailscale serve, which keeps it on your tailnet." });
  }
  if (!lan && !remoteEnabled() && viaTailscaleServe(req)) {
    return sendJson(res, 403, { error: "Remote access is off. Tick Allow the mobile apps over Tailscale in Birdsong's Settings." });
  }
  const url = new URL(req.url ?? "/", baseUrl);
  const pathname = url.pathname.replace(/\/$/, "") || "/";
  const mcpMatch = /^\/mcp\/([^/]+)$/.exec(pathname);
  if (!lan && mcpMatch) return handleMcpRequest(req, res, decodeURIComponent(mcpMatch[1]!), sessions);
  if (pathname === "/devices") {
    if (!bearerAuthorized(req.headers.authorization, remoteToken)) return sendJson(res, 401, { error: "Unauthorized" });
    return handleDeviceRequest(req, res, devices);
  }
  if (pathname === "/live-activity") {
    if (!bearerAuthorized(req.headers.authorization, remoteToken)) return sendJson(res, 401, { error: "Unauthorized" });
    return handleLiveActivityRequest(req, res, liveActivityTokens, refreshLiveActivity);
  }
  if (pathname === "/voice" || pathname.startsWith("/voice/")) {
    // The mobile token only: scripts and agents (with the local token) can't take the mic.
    if (!bearerAuthorized(req.headers.authorization, remoteToken)) return sendJson(res, 401, { error: "Unauthorized" });
    return handleVoiceRequest(req, res, pathname, voice);
  }
  const authorized = requestAuthorized(req, localToken, remoteToken);
  if (pathname === "/sessions/find" || pathname === "/sessions/find/stop") {
    if (!authorized) return sendJson(res, 401, { error: "Unauthorized" });
    return handleFindRequest(req, res, url, sessions);
  }
  if (req.method === "POST" && pathname === "/files/open") {
    // Local only: it acts on this computer's screen.
    if (!authorized || viaTailscaleServe(req) || lan) return sendJson(res, 401, { error: "Unauthorized" });
    return handleOpenFiles(req, res, openFiles);
  }
  if (req.method === "GET" && pathname === "/agent-health/events") {
    if (!authorized) return sendJson(res, 401, { error: "Unauthorized" });
    return hub.agentUpdates.open(req, res);
  }
  const streamMatch = req.method === "GET" ? /^\/(?:sessions\/([^/]+)\/(?:turns\/([^/]+)\/)?)?events$/.exec(pathname) : null;
  if (!streamMatch) return handleControlRequest(req, res, authorized, baseUrl, sessions);

  if (!authorized) return sendJson(res, 401, { error: "Unauthorized" });
  const sessionId = streamMatch[1] && decodeURIComponent(streamMatch[1]);
  if (!sessionId) return hub.openList(req, res);
  if (!sessions.getSession(sessionId)) return sendJson(res, 404, { error: "Session not found" });
  const turnId = streamMatch[2] && decodeURIComponent(streamMatch[2]);
  if (turnId) return hub.turnDetails.open(sessionId, turnId, req, res);
  return hub.openTranscript(sessionId, req, res, url.searchParams.get("aroundTurnId") ?? undefined);
}
