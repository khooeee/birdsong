import type { IncomingMessage, ServerResponse } from "node:http";
import type { VoiceAgent } from "../voice/VoiceAgent";
import { sendJson } from "./sendJson";

/** The audio socket starts and resumes calls. HTTP can still stop a call while its socket is down. */
export function handleVoiceRequest(
  req: IncomingMessage,
  res: ServerResponse,
  pathname: string,
  voice: VoiceAgent,
): void {
  if (req.method === "POST" && pathname === "/voice/stop") {
    voice.stopPhone();
    return sendJson(res, 200, { ok: true });
  }
  // Earlier socket clients check for direct voice and acknowledge opening over HTTP.
  if (req.method === "GET" && pathname === "/voice") return sendJson(res, 200, { ...voice.getStatus(), directVoice: true });
  if (req.method === "POST" && pathname === "/voice/open") return sendJson(res, 200, { ok: true });
  if (req.method === "POST" && pathname === "/voice/start") {
    return sendJson(res, 410, { error: "Update the Birdsong app on this device to use voice." });
  }
  return sendJson(res, 404, { error: "Not found" });
}
