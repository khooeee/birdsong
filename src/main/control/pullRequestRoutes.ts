import type { IncomingMessage, ServerResponse } from "node:http";
import type { SessionManager } from "../sessions/SessionManager";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

export async function handlePullRequestRequest(
  req: IncomingMessage, res: ServerResponse, method: string, pathname: string, sessions: SessionManager,
): Promise<boolean> {
  const match = /^\/sessions\/([^/]+)\/pull-requests$/.exec(pathname);
  if (method !== "DELETE" || !match) return false;
  const sessionId = decodeURIComponent(match[1]!);
  if (!sessions.getSession(sessionId)) sendJson(res, 404, { error: "Session not found" });
  else {
    await sessions.pullRequests.remove(sessionId, (await readJson(req)).url);
    sendJson(res, 200, { ok: true });
  }
  return true;
}
