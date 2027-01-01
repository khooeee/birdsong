import type { ServerResponse } from "node:http";
import { requireSession } from "../sessions/requireSession";
import type { SessionManager } from "../sessions/SessionManager";
import { sendJson } from "./sendJson";

/** A phone reads a background task's output, stops a running one, or clears finished ones. */
export async function handleBackgroundTaskRequest(
  res: ServerResponse, method: string, pathname: string, sessions: SessionManager,
): Promise<boolean> {
  const allMatch = /^\/sessions\/([^/]+)\/background-tasks$/.exec(pathname);
  if (allMatch) {
    if (method !== "DELETE") return false;
    const sessionId = decodeURIComponent(allMatch[1]!);
    requireSession(sessions, sessionId);
    sessions.backgroundTasks.clear(sessionId);
    sendJson(res, 200, { ok: true });
    return true;
  }
  const match = /^\/sessions\/([^/]+)\/background-tasks\/([^/]+)(\/stop)?$/.exec(pathname);
  if (!match) return false;
  const sessionId = decodeURIComponent(match[1]!);
  const taskId = decodeURIComponent(match[2]!);
  if (match[3]) {
    if (method !== "POST") return false;
    if (await sessions.backgroundTasks.stop(sessionId, taskId)) sendJson(res, 200, { ok: true });
    else sendJson(res, 409, { error: "That task has already ended or could not be stopped" });
    return true;
  }
  if (method === "DELETE") {
    requireSession(sessions, sessionId);
    if (sessions.backgroundTasks.clear(sessionId, taskId)) sendJson(res, 200, { ok: true });
    else sendJson(res, 409, { error: "That task is still running" });
    return true;
  }
  if (method !== "GET") return false;
  const output = await sessions.backgroundTasks.output(sessionId, taskId);
  if (output === null) sendJson(res, 404, { error: "That task is no longer listed" });
  else sendJson(res, 200, { output });
  return true;
}
