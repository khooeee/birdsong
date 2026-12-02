import type { IncomingMessage, ServerResponse } from "node:http";
import type { FindInSessionsHit } from "../../shared/findInSessionsHit";
import type { SessionManager } from "../sessions/SessionManager";
import { SseStream } from "../remote/SseStream";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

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
  let stopped = false;
  const stream = new SseStream(req, res, () => {
    closed = true;
    if (id) activeSearches.delete(id);
  });
  if (id) activeSearches.set(id, () => { stopped = true; });
  stream.send("findProgress", { scanned: 0, total: 0, matchCount: 0 });

  try {
    await sessions.streamFindInSessions(query, () => !closed && !stopped, (channel, payload) => {
      if (closed) return;
      if (channel === "find:progress") {
        const { scanned, total, matchCount } = payload as { scanned: number; total: number; matchCount: number };
        stream.send("findProgress", { scanned, total, matchCount });
      } else if (channel === "find:chunk") {
        const { added } = payload as { added: FindInSessionsHit[] };
        stream.send("findChunk", { added });
      } else if (channel === "find:done") {
        const { stopped: wasStopped } = payload as { stopped: boolean };
        stream.send("findDone", { stopped: wasStopped });
      }
    });
  } catch (error) {
    console.warn("[remote] find failed:", error);
  } finally {
    if (id) activeSearches.delete(id);
    if (!closed) stream.close();
  }
}
