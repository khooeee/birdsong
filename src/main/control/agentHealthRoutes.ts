import type { ServerResponse } from "node:http";
import { isAgentKind } from "../../shared/agentKind";
import { readAgentHealth } from "../agentHealth/readAgentHealth";
import { updateAgentCli } from "../agentHealth/updateAgentCli";
import type { SessionManager } from "../sessions/SessionManager";
import { sendJson } from "./sendJson";

/** GET /agent-health/:agent and POST /agent-health/:agent/update; false when the route is not one of them. */
export async function handleAgentHealthRequest(
  res: ServerResponse,
  method: string,
  pathname: string,
  sessions: SessionManager,
): Promise<boolean> {
  const match = /^\/agent-health\/([^/]+)(\/update)?$/.exec(pathname);
  if (!match) return false;
  const agent = decodeURIComponent(match[1]!);
  const update = match[2] !== undefined;
  if (method !== (update ? "POST" : "GET")) return false;
  if (!isAgentKind(agent)) {
    sendJson(res, 404, { error: `Unknown agent ${agent}` });
  } else if (update) {
    sendJson(res, 200, await updateAgentCli(agent, () => sessions.restartWarmAgents()));
  } else {
    sendJson(res, 200, await readAgentHealth(agent));
  }
  return true;
}
