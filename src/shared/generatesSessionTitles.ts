import type { AgentKind } from "./agentKind";

/**
 * Agents that title a session from its first prompts, over ACP (`session_info_update`). Pi does with
 * `assets/pi-mcp/write-session-title.js` and Kilo through `KiloTitleWorkaround`. Muse sends a random name instead.
 */
export function generatesSessionTitles(agent: AgentKind | undefined): boolean {
  return agent !== undefined && agent !== "muse";
}
