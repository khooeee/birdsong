import type { IncomingMessage, ServerResponse } from "node:http";
import type { FindEvents } from "../../shared/birdsongEvents";
import type { SessionManager } from "../sessions/SessionManager";
import { SseStream } from "../remote/SseStream";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

const remoteEvent: Record<keyof FindEvents, string> = {
  "find:progress": "findProgress",
  "find:chunk": "findChunk",
  "find:done": "findDone",
};

const activeSearches = new Map<string, () => void>();

/** Stream uncapped history search results over SSE, or stop an in-flight search so partial hits flush. */
export async function handleFindRequest(
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
  sessions: SessionManager,
): Promise<void> {
  const method = (req.method ?? "GET").toUpperCase();
  const pathname = url.pathname.replace(/\/$/, "");

  if (method === "POST" && pathname === "/sessions/find/stop") {
    const body = await readJson(req);
    const id = url.searchParams.get("id") || (typeof body.id === "string" ? body.id : "");
    if (id) activeSearches.get(id)?.();
    return sendJson(res, 200, { ok: true });
  }

  if (method !== "GET" || pathname !== "/sessions/find") {
    return sendJson(res, 404, { error: "Not found" });
  }

  const query = url.searchParams.get("q") ?? "";
  const id = url.searchParams.get("id") ?? "";
  if (id) activeSearches.get(id)?.();

  let closed = false;
  const search = new AbortController();
  const stream = new SseStream(req, res, () => {
    closed = true;
    search.abort();
    if (id) activeSearches.delete(id);
  });
  if (id) activeSearches.set(id, () => search.abort());
  stream.send(remoteEvent["find:progress"], { scanned: 0, total: 0, matchCount: 0 });

  try {
    await sessions.find.stream(query, search.signal, (channel, payload) => {
      if (closed) return;
      // The stream identifies the search on mobile. Only the desktop uses a numeric search id.
      const { searchId: _searchId, ...result } = payload;
      stream.send(remoteEvent[channel], result);
    });
  } catch (error) {
    console.warn("[remote] find failed:", error);
  } finally {
    if (id) activeSearches.delete(id);
    if (!closed) stream.close();
  }
}
