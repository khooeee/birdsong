import type { IncomingMessage, ServerResponse } from "node:http";
import type { SessionManager } from "../sessions/SessionManager";
import { WorkflowsStore } from "../workflows/WorkflowsStore";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

/** List saved names, start one in an open session, and control the step shown on a paired device. */
export async function handleWorkflowRequest(
  req: IncomingMessage, res: ServerResponse, method: string, pathname: string, sessions: SessionManager,
): Promise<boolean> {
  if (method === "GET" && pathname === "/workflows") {
    const workflows = await new WorkflowsStore().available();
    sendJson(res, 200, workflows.map(({ name }) => name));
    return true;
  }

  const start = /^\/sessions\/([^/]+)\/workflow\/start$/.exec(pathname);
  if (method === "POST" && start) {
    const { name, input } = await readJson(req);
    if (typeof name !== "string" || !name.trim()) throw new Error("name is required");
    if (input !== undefined && typeof input !== "string") throw new Error("input must be a string");
    await sessions.workflows.startSaved(decodeURIComponent(start[1]!), name, input ?? "");
    sendJson(res, 200, { ok: true });
    return true;
  }

  const match = /^\/sessions\/([^/]+)\/workflow$/.exec(pathname);
  if (method !== "POST" || !match) return false;
  const sessionId = decodeURIComponent(match[1]!);
  const { action, actionId } = await readJson(req);
  if (action !== "retry" && action !== "skip" && action !== "stop") throw new Error("action must be retry, skip or stop");
  if (typeof actionId !== "string" || !actionId) throw new Error("actionId is required");
  const session = sessions.getSessionPayload(sessionId);
  if (!session) {
    sendJson(res, 404, { error: "Session not found" });
    return true;
  }
  const { workflow } = session;
  if (workflow?.actionId !== actionId) {
    sendJson(res, 409, { error: "The workflow has changed. Check its current step." });
    return true;
  }
  if (action === "retry" && workflow.status !== "paused" && workflow.status !== "waiting") {
    throw new Error("Only a paused or unfinished step can be retried.");
  }
  // The runner also enforces approval gates on Skip.
  await sessions.workflows[action](sessionId);
  sendJson(res, 200, { ok: true });
  return true;
}
