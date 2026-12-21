import type { AgentKind } from "../../shared/agentKind";
import { AGENT_LABELS } from "../../shared/agentLabels";
import type { AgentUsage } from "../../shared/agentUsage";
import { errorMessage } from "../../shared/errorMessage";
import { USAGE_PAGES } from "../../shared/usagePages";
import { USAGE_READERS } from "./usageReaders";

/**
 * Reads one agent's usage on demand and includes its dashboard when available.
 * Undefined means Birdsong has no usage source for the agent.
 */
export async function readAgentUsage(kind: AgentKind): Promise<AgentUsage | undefined> {
  const base = { agent: kind, name: AGENT_LABELS[kind], meters: [], notes: [] };
  const page = USAGE_PAGES[kind];
  const read = USAGE_READERS[kind];
  if (!read) return page ? { ...base, page } : undefined;
  try {
    const usage = await read();
    return { ...base, page, ...usage, notes: usage.notes ?? [] };
  } catch (error) {
    // Claude's reset link is a separate action, so still explain why its meters are missing.
    if (page && kind !== "claude") return { ...base, page };
    return { ...base, page, error: errorMessage(error) };
  }
}
