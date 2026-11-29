import { getAppSettings } from "../appSettings";
import type { SessionAgents } from "./SessionAgents";
import type { SessionState } from "./SessionState";

/** Warm agents respawn with the new setting; turning it off also drops predictions composers would fill. */
export function promptSuggestionsChanged(state: SessionState, agents: SessionAgents): void {
  agents.restartWarm();
  if (getAppSettings().promptSuggestions) return;
  let cleared = false;
  for (const session of state.sessions.values()) {
    if (!session.promptSuggestion) continue;
    session.promptSuggestion = undefined;
    cleared = true;
  }
  if (cleared) state.emitSessions();
}
