import { parseAgentOrder } from "../../shared/agentOrder";
import { parseAutoContinueAgents } from "../../shared/parseAutoContinueAgents";
import { historyLimits } from "../../shared/historyLimits";
import { snoozePreferences } from "../../shared/snoozePreferences";
import type { AppSettings } from "../../shared/appSettings";
import { keybindingError } from "../../shared/keybindings/validateKeybindings";
import { sameNameSet } from "../../shared/sameNameSet";
import { getAppSettings, patchAppSettings } from "../appSettings";
import type { HistoryCleanup } from "../history/HistoryCleanup";
import type { HomeSession } from "../home/HomeSession";
import { keybindingSettingsStore } from "../storage/keybindingSettingsStore";
import type { SessionDeps } from "./SessionDeps";
import { promptSuggestionsChanged } from "./promptSuggestionsChanged";

/**
 * A new Home folder or agent replaces the Home chat. Toggling prompt suggestions, agent permissions or agent questions, or changing
 * which MCP servers new sessions leave out, restarts warm agents. New history limits apply right away.
 */
export async function updateSessionSettings(
  { state, persistence, agents }: SessionDeps,
  home: HomeSession,
  historyCleanup: HistoryCleanup,
  patch: Partial<AppSettings>,
): Promise<AppSettings> {
  const previous = getAppSettings();
  const bindings = patch.keybindings;
  if (bindings !== undefined) {
    const error = !bindings || typeof bindings !== "object" || Array.isArray(bindings)
      ? "Invalid keybindings." : keybindingError(bindings);
    if (error) throw new Error(error);
    await keybindingSettingsStore.save(bindings);
  }
  if (patch.agentOrder !== undefined) patch = { ...patch, agentOrder: parseAgentOrder(patch.agentOrder) };
  if (patch.autoContinueAgents !== undefined) {
    patch = { ...patch, autoContinueAgents: parseAutoContinueAgents(patch.autoContinueAgents) };
  }
  if (patch.snoozeTypes !== undefined) patch = { ...patch, snoozeTypes: snoozePreferences(patch.snoozeTypes) };
  if (patch.historyMaxGb !== undefined || patch.historyMaxMonths !== undefined) {
    patch = { ...patch, ...historyLimits.parse({ ...previous, ...patch }) };
  }
  const next = patchAppSettings(patch);
  void persistence.persistStateFile();
  state.send("settings:changed", next);
  if (patch.snoozeTypes !== undefined) state.send("snoozeTypes:changed", undefined);
  if (bindings !== undefined) state.send("keybindings:changed", bindings);
  if (patch.homeCwd !== undefined || patch.homeAgent !== undefined) void home.sync().catch(console.error);
  if (patch.promptSuggestions !== undefined && patch.promptSuggestions !== previous.promptSuggestions) {
    promptSuggestionsChanged(state, agents);
  }
  if (next.historyMaxGb !== previous.historyMaxGb || next.historyMaxMonths !== previous.historyMaxMonths) historyCleanup.run();
  const askChanged = next.askAgentPermissions !== previous.askAgentPermissions ||
    next.agentQuestions !== previous.agentQuestions;
  if (askChanged || !sameNameSet(next.lastMcpServersOff, previous.lastMcpServersOff)) agents.restartWarm();
  return next;
}
