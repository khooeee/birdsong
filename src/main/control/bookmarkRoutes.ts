import type { IncomingMessage, ServerResponse } from "node:http";
import type { SessionBookmarks } from "../sessions/SessionBookmarks";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

export async function handleBookmarkRequest(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  pathname: string,
  bookmarks: SessionBookmarks,
): Promise<boolean> {
  const match = /^\/sessions\/([^/]+)\/bookmarks$/.exec(pathname);
  if (!match || (method !== "GET" && method !== "PUT")) return false;
  const sessionId = decodeURIComponent(match[1]!);
  if (method === "GET") {
    sendJson(res, 200, await bookmarks.read(sessionId));
  } else {
    const { turnId, eventId, saved } = await readJson(req);
    if (typeof turnId !== "string" || !turnId || typeof eventId !== "string" || !eventId || typeof saved !== "boolean") {
      sendJson(res, 400, { error: "turnId, eventId and saved are required" });
    } else {
      sendJson(res, 200, await bookmarks.set(sessionId, turnId, eventId, saved));
    }
  }
  return true;
}
