import type { AgentKind } from "../../shared/agentKind";

// The new-session form has no live ACP session. These adapters advertise a Plan choice.
// Once connected, the agent's reported config options take precedence.
const planningAgents = new Set<AgentKind>([
  "antigravity", "claude", "codex", "copilot", "cursor", "devin", "kilo", "opencode",
]);

export function agentOffersPlanning(agent: AgentKind): boolean {
  return planningAgents.has(agent);
}
