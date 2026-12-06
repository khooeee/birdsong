import type { IncomingMessage, ServerResponse } from "node:http";
import { transcriptPullRequests } from "../../shared/transcriptPullRequests";
import { addRequestedSnooze } from "../sessions/addRequestedSnooze";
import type { SessionManager } from "../sessions/SessionManager";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

/**
 * A session's snoozes: GET lists the PRs its transcript links, POST adds a snooze, and DELETE with a snooze id
 * cancels one. Returns false for any other request.
 */
export async function handleSnoozeRequest(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  pathname: string,
  sessions: SessionManager,
): Promise<boolean> {
  const match = /^\/sessions\/([^/]+)\/snooze(?:\/([^/]+))?$/.exec(pathname);
  if (!match) return false;
  const sessionId = decodeURIComponent(match[1]!);
  const snoozeId = match[2] && decodeURIComponent(match[2]);
  if (method === "GET" && !snoozeId) {
    if (!sessions.getSession(sessionId)) sendJson(res, 404, { error: "Session not found" });
    else sendJson(res, 200, transcriptPullRequests(await sessions.getTranscript(sessionId)).map(({ url }) => url));
  } else if (method === "POST" && !snoozeId) {
    sendJson(res, 200, { sessionId, ...(await addRequestedSnooze(sessions, sessionId, await readJson(req))), ok: true });
  } else if (method === "DELETE" && snoozeId) {
    await sessions.snoozes.cancel(sessionId, snoozeId);
    const pinned = sessions.list().pinned.some((session) => session.id === sessionId);
    sendJson(res, 200, { sessionId, pinned, snoozes: sessions.getSession(sessionId)?.snoozes ?? [], ok: true });
  } else {
    sendJson(res, 404, { error: "Not found" });
  }
  return true;
}
