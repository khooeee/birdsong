import type { AgentKind } from "./agentKind";

/** Pi only names a session on `/name`; OpenCode and Kilo never send their title over ACP; Muse sends a random name. */
const UNTITLED = new Set<AgentKind>(["kilo", "muse", "opencode", "pi"]);

/** Agents that title a session from its first prompt (ACP `session_info_update`). */
export function generatesSessionTitles(agent: AgentKind | undefined): boolean {
  return agent !== undefined && !UNTITLED.has(agent);
}
