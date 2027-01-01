import type { IncomingMessage, ServerResponse } from "node:http";
import { requireSession } from "../sessions/requireSession";
import type { SessionManager } from "../sessions/SessionManager";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

export async function handlePullRequestRequest(
  req: IncomingMessage, res: ServerResponse, method: string, pathname: string, sessions: SessionManager,
): Promise<boolean> {
  const match = /^\/sessions\/([^/]+)\/pull-requests$/.exec(pathname);
  if (!match || (method !== "POST" && method !== "DELETE")) return false;
  const sessionId = decodeURIComponent(match[1]!);
  requireSession(sessions, sessionId);
  const { url } = await readJson(req);
  if (method === "POST") {
    await sessions.pullRequests.add(sessionId, url);
    const pullRequestUrls = sessions.getSession(sessionId)?.pullRequestUrls ?? [];
    sendJson(res, 200, { ok: true, pullRequestUrls });
  } else {
    await sessions.pullRequests.remove(sessionId, url);
    sendJson(res, 200, { ok: true });
  }
  return true;
}
