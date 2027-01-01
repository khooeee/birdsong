import type { AgentKind } from "../../../shared/agentKind";
import { useLoadedOnce } from "../layout/useLoadedOnce";

// Last answer from main, so reopening the modal does not flash unavailable agents.
let cached: AgentKind[] | null = null;

async function load(): Promise<AgentKind[]> {
  cached = await window.birdsong.availableAgents();
  return cached;
}

/** Installed agents; null until the main process first answers. Rechecks on mount. */
export function useAvailableAgents(): AgentKind[] | null {
  return useLoadedOnce<AgentKind[] | null>(load, cached);
}
