import type { AgentKind } from "../../shared/agentKind";
import { AGENT_LABELS } from "../../shared/agentLabels";
import type { AgentUsage } from "../../shared/agentUsage";
import { errorMessage } from "../../shared/errorMessage";
import { USAGE_PAGES } from "../../shared/usagePages";
import { readUsageSignIn } from "./readUsageSignIn";
import { USAGE_READERS } from "./usageReaders";

/**
 * Reads one agent's usage and login on demand and includes its dashboard when available.
 * Undefined means Birdsong has no usage source for the agent.
 */
export async function readAgentUsage(kind: AgentKind): Promise<AgentUsage | undefined> {
  const page = USAGE_PAGES[kind];
  const read = USAGE_READERS[kind];
  if (!read && !page) return undefined;
  const reading = read?.().then((usage) => ({ usage }), (error: unknown) => ({ error: errorMessage(error) }));
  const [result, signIn] = await Promise.all([reading, readUsageSignIn(kind)]);
  const base = { agent: kind, name: AGENT_LABELS[kind], meters: [], notes: [], page, signIn };
  if (!result) return base;
  if ("error" in result) {
    // Claude's reset link is a separate action, so still explain why its meters are missing.
    if (page && kind !== "claude") return base;
    return { ...base, error: result.error };
  }
  return { ...base, ...result.usage, notes: result.usage.notes ?? [] };
}
