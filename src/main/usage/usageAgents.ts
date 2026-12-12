import { AGENT_LABELS } from "../../shared/agentLabels";
import type { UsageAgent } from "../../shared/usageAgent";
import { USAGE_PAGES } from "../../shared/usagePages";
import { availableAgents } from "../acp/availableAgents";
import { USAGE_READERS } from "./usageReaders";

/** Installed agents with usage to show, in the saved agent order. */
export async function usageAgents(): Promise<UsageAgent[]> {
  const installed = await availableAgents();
  return installed
    .filter((kind) => USAGE_READERS[kind] || USAGE_PAGES[kind])
    .map((agent) => ({ agent, name: AGENT_LABELS[agent] }));
}
