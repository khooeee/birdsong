import type { IncomingMessage, ServerResponse } from "node:http";
import { agentOffersPlanning } from "../acp/agentOffersPlanning";
import { availableAgents } from "../acp/availableAgents";
import type { SessionManager } from "../sessions/SessionManager";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

/** Mobile planning controls share the desktop's mode switch and Build operations. */
export async function handlePlanRequest(
  req: IncomingMessage, res: ServerResponse, method: string, pathname: string, sessions: SessionManager,
): Promise<boolean> {
  if (method === "GET" && pathname === "/agents/planning") {
    sendJson(res, 200, (await availableAgents()).filter(agentOffersPlanning));
    return true;
  }
  const match = /^\/sessions\/([^/]+)\/(plan-mode|build-plan)$/.exec(pathname);
  if (method !== "POST" || !match) return false;

  const sessionId = decodeURIComponent(match[1]!);
  if (!sessions.getSession(sessionId)) {
    sendJson(res, 404, { error: "Session not found" });
    return true;
  }
  const body = await readJson(req);
  if (match[2] === "plan-mode") {
    const { active } = body;
    if (typeof active !== "boolean") {
      sendJson(res, 400, { error: "active must be a boolean" });
      return true;
    }
    await sessions.setPlanningMode(sessionId, active);
  } else {
    const { eventId } = body;
    if (typeof eventId !== "string" || !eventId.trim()) {
      sendJson(res, 400, { error: "eventId is required" });
      return true;
    }
    await sessions.buildPlan(sessionId, eventId);
  }
  sendJson(res, 200, { ok: true });
  return true;
}
