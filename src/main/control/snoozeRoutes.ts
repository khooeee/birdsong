import { enabledSnoozeTypes } from "../../shared/enabledSnoozeTypes";
import type { IncomingMessage, ServerResponse } from "node:http";
import { addRequestedSnooze } from "../sessions/addRequestedSnooze";
import { requireSession } from "../sessions/requireSession";
import type { SessionManager } from "../sessions/SessionManager";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

/**
 * Sets, cancels, or wakes snoozes, and lists PR links available as snooze triggers.
 * Returns false for any other request.
 */
export async function handleSnoozeRequest(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  pathname: string,
  query: URLSearchParams,
  sessions: SessionManager,
): Promise<boolean> {
  if (method === "GET" && pathname === "/snooze-types") {
    sendJson(res, 200, enabledSnoozeTypes(sessions.getSettings().snoozeTypes));
    return true;
  }
  if (method === "POST" && pathname === "/snooze-groups/wake") {
    const { group } = await readJson(req);
    const sessionIds = await sessions.snoozes.wakeGroup(group);
    sendJson(res, 200, { ok: true, sessionIds });
    return true;
  }
  const match = /^\/sessions\/([^/]+)\/snooze$/.exec(pathname);
  if (!match) return false;
  const sessionId = decodeURIComponent(match[1]!);
  if (method === "GET") {
    requireSession(sessions, sessionId);
    sendJson(res, 200, await sessions.pullRequests.list(sessionId));
  } else if (method === "POST") {
    sendJson(res, 200, { sessionId, ...(await addRequestedSnooze(sessions, sessionId, await readJson(req))), ok: true });
  } else if (method === "DELETE") {
    // Cancelling pins the session unless the client asks for Recent.
    if (query.get("to") === "recent") await sessions.snoozes.cancelToRecent(sessionId);
    else await sessions.snoozes.cancel(sessionId);
    const pinned = sessions.list().pinned.some((session) => session.id === sessionId);
    sendJson(res, 200, { sessionId, pinned, ok: true });
  } else {
    sendJson(res, 404, { error: "Not found" });
  }
  return true;
}
