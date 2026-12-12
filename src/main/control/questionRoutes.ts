import type { IncomingMessage, ServerResponse } from "node:http";
import type { SessionManager } from "../sessions/SessionManager";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

/** `POST /sessions/:id/question`: a phone answers a question or reviews a workflow result. */
export async function handleQuestionRequest(
  req: IncomingMessage, res: ServerResponse, method: string, pathname: string, sessions: SessionManager,
): Promise<boolean> {
  const match = /^\/sessions\/([^/]+)\/question$/.exec(pathname);
  if (method !== "POST" || !match) return false;
  const sessionId = decodeURIComponent(match[1]!);
  if (!sessions.getSession(sessionId)) {
    sendJson(res, 404, { error: "Session not found" });
    return true;
  }
  const { requestId, reply } = await readJson(req);
  if (typeof requestId !== "string") {
    sendJson(res, 400, { error: "requestId must be a string" });
    return true;
  }
  if (!sessions.questions.answer(sessionId, requestId, reply)) {
    sendJson(res, 409, { error: "That request is no longer waiting or the reply is invalid" });
    return true;
  }
  sendJson(res, 200, { ok: true });
  return true;
}
