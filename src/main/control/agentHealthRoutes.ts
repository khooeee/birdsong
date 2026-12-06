import type { ServerResponse } from "node:http";
import { isAgentKind } from "../../shared/agentKind";
import { agentUpdateStatus } from "../agentHealth/agentUpdateStatus";
import { readAgentHealth } from "../agentHealth/readAgentHealth";
import { updateAgentCli } from "../agentHealth/updateAgentCli";
import type { SessionManager } from "../sessions/SessionManager";
import { sendJson } from "./sendJson";

/**
 * GET /agent-health/:agent and POST /agent-health/:agent/update; false when the route is not one of them.
 * An update answers when it finishes, or at once with `?wait=false`, which phones use since it can take minutes.
 */
export async function handleAgentHealthRequest(
  res: ServerResponse,
  method: string,
  url: URL,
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
    const run = updateAgentCli(agent, () => sessions.restartWarmAgents());
    if (url.searchParams.get("wait") === "false") sendJson(res, 202, agentUpdateStatus.snapshot());
    else sendJson(res, 200, await run);
  } else {
    sendJson(res, 200, await readAgentHealth(agent));
  }
  return true;
}
