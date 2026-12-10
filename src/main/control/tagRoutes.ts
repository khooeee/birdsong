import type { IncomingMessage, ServerResponse } from "node:http";
import type { SessionManager } from "../sessions/SessionManager";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

/** POST replaces a session's tags. Returns false for any other request. */
export async function handleTagRequest(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  pathname: string,
  sessions: SessionManager,
): Promise<boolean> {
  const match = /^\/sessions\/([^/]+)\/tags$/.exec(pathname);
  if (!match || method !== "POST") return false;
  const sessionId = decodeURIComponent(match[1]!);
  const { tags } = await readJson(req);
  sendJson(res, 200, { sessionId, tags: sessions.setSessionTags(sessionId, tags), ok: true });
  return true;
}
