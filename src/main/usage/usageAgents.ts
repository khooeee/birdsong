import { AGENT_KINDS } from "../../shared/agentKind";
import { AGENT_LABELS } from "../../shared/agentLabels";
import type { UsageAgent } from "../../shared/usageAgent";
import { USAGE_PAGES } from "../../shared/usagePages";
import { availableAgents } from "../acp/availableAgents";
import { USAGE_READERS } from "./usageReaders";

/** Installed agents with usage to show, ordered alphabetically by display name. */
export async function usageAgents(): Promise<UsageAgent[]> {
  const installed = new Set(await availableAgents());
  return AGENT_KINDS
    .filter((kind) => installed.has(kind) && (USAGE_READERS[kind] || USAGE_PAGES[kind]))
    .map((agent) => ({ agent, name: AGENT_LABELS[agent] }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
