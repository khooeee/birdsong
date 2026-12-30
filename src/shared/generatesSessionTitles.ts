import type { AgentKind } from "./agentKind";

/** OpenCode and Kilo never send their title over ACP; Muse sends a random name. */
const UNTITLED = new Set<AgentKind>(["kilo", "muse", "opencode"]);

/** Agents that title a session from its first prompt (ACP `session_info_update`). Pi does with `assets/pi-mcp/write-session-title.js`. */
export function generatesSessionTitles(agent: AgentKind | undefined): boolean {
  return agent !== undefined && !UNTITLED.has(agent);
}
