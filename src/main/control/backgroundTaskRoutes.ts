import type { ServerResponse } from "node:http";
import type { SessionManager } from "../sessions/SessionManager";
import { sendJson } from "./sendJson";

/** A phone reads a background task's output, or stops it. */
export async function handleBackgroundTaskRequest(
  res: ServerResponse, method: string, pathname: string, sessions: SessionManager,
): Promise<boolean> {
  const match = /^\/sessions\/([^/]+)\/background-tasks\/([^/]+)(\/stop)?$/.exec(pathname);
  if (!match || method !== (match[3] ? "POST" : "GET")) return false;
  const sessionId = decodeURIComponent(match[1]!);
  const taskId = decodeURIComponent(match[2]!);
  if (match[3]) {
    if (await sessions.backgroundTasks.stop(sessionId, taskId)) sendJson(res, 200, { ok: true });
    else sendJson(res, 409, { error: "That task has already ended or could not be stopped" });
    return true;
  }
  const output = await sessions.backgroundTasks.output(sessionId, taskId);
  if (output === null) sendJson(res, 404, { error: "That task is no longer listed" });
  else sendJson(res, 200, { output });
  return true;
}
