import type { AgentHealth } from "./agentHealth";

/** How an agent CLI update went, and the agent's health read again afterwards. */
export interface AgentUpdateResult {
  ok: boolean;
  /** E.g. "Updated 2.1.3 → 2.1.4", "Already up to date", or the end of the error output. */
  message: string;
  health: AgentHealth;
}
