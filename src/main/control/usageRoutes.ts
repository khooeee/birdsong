import type { ServerResponse } from "node:http";
import { isAgentKind } from "../../shared/agentKind";
import { consumeCodexResetCredit } from "../usage/codex/consumeCodexResetCredit";
import { readAgentUsage } from "../usage/readAgentUsage";
import { usageAgents } from "../usage/usageAgents";
import { sendJson } from "./sendJson";

/** Lists the agents with usage, reads one agent's, or spends a Codex reset. Returns false for any other request. */
export async function handleUsageRequest(res: ServerResponse, method: string, pathname: string): Promise<boolean> {
  if (method === "GET" && pathname === "/usage") {
    sendJson(res, 200, await usageAgents());
    return true;
  }

  const usageMatch = /^\/usage\/([^/]+)$/.exec(pathname);
  if (method === "GET" && usageMatch) {
    const agent = decodeURIComponent(usageMatch[1]!);
    const usage = isAgentKind(agent) ? await readAgentUsage(agent) : undefined;
    if (usage) sendJson(res, 200, usage);
    else sendJson(res, 404, { error: `No usage for ${agent}` });
    return true;
  }

  const resetMatch = /^\/usage\/([^/]+)\/reset-credits\/([^/]+)$/.exec(pathname);
  if (method === "POST" && resetMatch) {
    const agent = decodeURIComponent(resetMatch[1]!);
    if (agent === "codex") {
      sendJson(res, 200, { outcome: await consumeCodexResetCredit(decodeURIComponent(resetMatch[2]!)) });
    } else {
      sendJson(res, 404, { error: `No reset credits for ${agent}` });
    }
    return true;
  }
  return false;
}
