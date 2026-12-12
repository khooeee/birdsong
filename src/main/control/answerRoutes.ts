import type { IncomingMessage, ServerResponse } from "node:http";
import type { SessionManager } from "../sessions/SessionManager";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

/** A phone answers a pending permission, question or workflow approval. */
export async function handleAnswerRequest(
  req: IncomingMessage, res: ServerResponse, method: string, pathname: string, sessions: SessionManager,
): Promise<boolean> {
  const match = /^\/sessions\/([^/]+)\/(permission|question)$/.exec(pathname);
  if (method !== "POST" || !match) return false;
  const sessionId = decodeURIComponent(match[1]!);
  if (!sessions.getSession(sessionId)) {
    sendJson(res, 404, { error: "Session not found" });
    return true;
  }
  const { requestId, optionId, reply } = await readJson(req);
  if (match[2] === "permission") {
    if (typeof requestId !== "string" || typeof optionId !== "string") {
      sendJson(res, 400, { error: "requestId and optionId must be strings" });
      return true;
    }
    if (!sessions.permissions.answer(sessionId, requestId, optionId)) {
      sendJson(res, 409, { error: "That request is no longer waiting" });
      return true;
    }
  } else {
    if (typeof requestId !== "string") {
      sendJson(res, 400, { error: "requestId must be a string" });
      return true;
    }
    if (!sessions.questions.answer(sessionId, requestId, reply)) {
      sendJson(res, 409, { error: "That request is no longer waiting or the reply is invalid" });
      return true;
    }
  }
  sendJson(res, 200, { ok: true });
  return true;
}
