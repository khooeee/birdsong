import type { IncomingMessage, ServerResponse } from "node:http";
import { errorMessage } from "../../shared/errorMessage";
import { readJson } from "../control/readJson";
import { sendJson } from "../control/sendJson";
import { APNS_TOKEN, APNS_TOPIC } from "./PushDevice";
import type { LiveActivityTokens } from "./LiveActivityTokens";

/**
 * `POST /live-activity` registers one running activity's push token; `DELETE /live-activity` drops every token
 * of a session whose activity ended. The mobile bearer token is required, like `/devices`.
 * `refresh` pushes the session's current state to the new token right away, so a killed app catches up at once.
 */
export async function handleLiveActivityRequest(
  req: IncomingMessage,
  res: ServerResponse,
  tokens: LiveActivityTokens,
  refresh: (sessionId: string) => void,
): Promise<void> {
  try {
    const method = (req.method ?? "GET").toUpperCase();
    if (method !== "POST" && method !== "DELETE") return sendJson(res, 404, { error: "Not found" });
    const body = await readJson(req);
    const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim() : "";
    if (!sessionId) return sendJson(res, 400, { error: "sessionId is required" });
    if (method === "DELETE") {
      await tokens.removeSession(sessionId);
      return sendJson(res, 200, { ok: true });
    }
    // APNs tokens are hex in any case.
    const token = typeof body.token === "string" ? body.token.trim().toLowerCase() : "";
    if (!APNS_TOKEN.test(token)) return sendJson(res, 400, { error: "token is required" });
    const topic = typeof body.topic === "string" ? body.topic.trim() : "";
    if (!APNS_TOPIC.test(topic)) return sendJson(res, 400, { error: "topic is required" });
    await tokens.upsert({ sessionId, token, sandbox: body.sandbox === true, topic });
    refresh(sessionId);
    return sendJson(res, 200, { ok: true });
  } catch (err) {
    return sendJson(res, 400, { error: errorMessage(err) });
  }
}
