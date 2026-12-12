import type { IncomingMessage, ServerResponse } from "node:http";
import { addRequestedSnooze } from "../sessions/addRequestedSnooze";
import type { SessionManager } from "../sessions/SessionManager";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

/**
 * A session's snooze: GET lists the session's PR links, POST sets the snooze, replacing any, and DELETE cancels it.
 * Returns false for any other request.
 */
export async function handleSnoozeRequest(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  pathname: string,
  sessions: SessionManager,
): Promise<boolean> {
  const match = /^\/sessions\/([^/]+)\/snooze$/.exec(pathname);
  if (!match) return false;
  const sessionId = decodeURIComponent(match[1]!);
  if (method === "GET") {
    if (!sessions.getSession(sessionId)) sendJson(res, 404, { error: "Session not found" });
    else sendJson(res, 200, await sessions.pullRequests.list(sessionId));
  } else if (method === "POST") {
    sendJson(res, 200, { sessionId, ...(await addRequestedSnooze(sessions, sessionId, await readJson(req))), ok: true });
  } else if (method === "DELETE") {
    await sessions.snoozes.cancel(sessionId);
    const pinned = sessions.list().pinned.some((session) => session.id === sessionId);
    sendJson(res, 200, { sessionId, pinned, ok: true });
  } else {
    sendJson(res, 404, { error: "Not found" });
  }
  return true;
}
