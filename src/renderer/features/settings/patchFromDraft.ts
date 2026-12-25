import type { AppSettings } from "../../../shared/appSettings";
import { isAgentKind } from "../../../shared/agentKind";
import { parseAgentOrder } from "../../../shared/agentOrder";
import { isLocalTime } from "../../../shared/isLocalTime";
import { parseOtlpEndpoint } from "../../../shared/parseOtlpEndpoint";
import type { SettingsDraft } from "./SettingsDraft";

/** Non-negative whole number from `text`, else `fallback`. */
function wholeNumber(text: string, fallback: number): number {
  const value = Number(text);
  return Number.isFinite(value) && value >= 0 ? Math.round(value) : fallback;
}

/** A TCP port from `text`, else `fallback`. */
function port(text: string, fallback: number): number {
  const value = wholeNumber(text, fallback);
  return value >= 1 && value <= 65535 ? value : fallback;
}

/** Settings to save from the form; blank or invalid fields keep `prefs`. The key and MCP servers save separately. */
export function patchFromDraft(draft: SettingsDraft, prefs: AppSettings): Partial<AppSettings> {
  return {
    ...(draft.keybindings === null ? {} : { keybindings: draft.keybindings }),
    soundEnabled: draft.soundEnabled,
    promptSuggestions: draft.promptSuggestions,
    askAgentPermissions: draft.askAgentPermissions,
    agentQuestions: draft.agentQuestions,
    pinOnSend: draft.pinOnSend,
    resumeOnLaunch: draft.resumeOnLaunch,
    sessionListMax: wholeNumber(draft.sessionListMax, prefs.sessionListMax),
    historyMaxGb: draft.historyMaxGb,
    historyMaxMonths: draft.historyMaxMonths,
    snoozeTypes: draft.snoozeTypes,
    snoozeNextDayEnabled: draft.snoozeNextDayEnabled,
    snoozeNextDayTime: isLocalTime(draft.snoozeNextDayTime) ? draft.snoozeNextDayTime : prefs.snoozeNextDayTime,
    homeCwd: draft.homeCwd.trim(),
    homeAgent: isAgentKind(draft.homeAgent) ? draft.homeAgent : prefs.homeAgent,
    agentOrder: parseAgentOrder(draft.agentOrder),
    autoContinue: draft.autoContinue,
    autoContinueAgents: draft.autoContinueAgents,
    voiceName: draft.voiceName.trim() || prefs.voiceName,
    voiceLanguage: draft.voiceLanguage.trim() || prefs.voiceLanguage,
    voiceIdleMinutes: wholeNumber(draft.voiceIdleMinutes, prefs.voiceIdleMinutes),
    otlpEndpoint: parseOtlpEndpoint(draft.otlpEndpoint) ?? prefs.otlpEndpoint,
    remoteEnabled: draft.remoteEnabled,
    controlPort: port(draft.controlPort, prefs.controlPort),
    tailscaleServePort: port(draft.tailscaleServePort, prefs.tailscaleServePort),
    lanEnabled: draft.lanEnabled,
    lanPort: port(draft.lanPort, prefs.lanPort),
    apnsKeyId: draft.apnsKeyId.trim(),
    apnsTeamId: draft.apnsTeamId.trim(),
  };
}
