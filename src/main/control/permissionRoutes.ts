import type { IncomingMessage, ServerResponse } from "node:http";
import type { SessionManager } from "../sessions/SessionManager";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

/** `POST /sessions/:id/permission`: a phone answers the tool call the session is waiting on. */
export async function handlePermissionRequest(
  req: IncomingMessage, res: ServerResponse, method: string, pathname: string, sessions: SessionManager,
): Promise<boolean> {
  const match = /^\/sessions\/([^/]+)\/permission$/.exec(pathname);
  if (method !== "POST" || !match) return false;
  const sessionId = decodeURIComponent(match[1]!);
  if (!sessions.getSession(sessionId)) {
    sendJson(res, 404, { error: "Session not found" });
    return true;
  }
  const { requestId, optionId } = await readJson(req);
  if (typeof requestId !== "string" || typeof optionId !== "string") {
    sendJson(res, 400, { error: "requestId and optionId must be strings" });
    return true;
  }
  if (!sessions.permissions.answer(sessionId, requestId, optionId)) {
    sendJson(res, 409, { error: "That request is no longer waiting" });
    return true;
  }
  sendJson(res, 200, { ok: true });
  return true;
}
