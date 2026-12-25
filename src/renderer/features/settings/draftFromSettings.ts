import type { AppSettings } from "../../../shared/appSettings";
import type { SettingsDraft } from "./SettingsDraft";

export function draftFromSettings(prefs: AppSettings): SettingsDraft {
  return {
    keybindings: null,
    soundEnabled: prefs.soundEnabled,
    promptSuggestions: prefs.promptSuggestions,
    askAgentPermissions: prefs.askAgentPermissions,
    agentQuestions: prefs.agentQuestions,
    pinOnSend: prefs.pinOnSend,
    resumeOnLaunch: prefs.resumeOnLaunch,
    sessionListMax: String(prefs.sessionListMax),
    historyMaxGb: prefs.historyMaxGb,
    historyMaxMonths: prefs.historyMaxMonths,
    snoozeTypes: prefs.snoozeTypes,
    snoozeNextDayEnabled: prefs.snoozeNextDayEnabled,
    snoozeNextDayTime: prefs.snoozeNextDayTime,
    homeCwd: prefs.homeCwd,
    homeAgent: prefs.homeAgent,
    agentOrder: prefs.agentOrder,
    autoContinue: prefs.autoContinue,
    autoContinueAgents: prefs.autoContinueAgents,
    mcpServers: null,
    voiceKey: null,
    voicePreferences: null,
    voiceName: prefs.voiceName,
    voiceLanguage: prefs.voiceLanguage,
    voiceIdleMinutes: String(prefs.voiceIdleMinutes),
    otlpEndpoint: prefs.otlpEndpoint,
    remoteEnabled: prefs.remoteEnabled,
    controlPort: String(prefs.controlPort),
    tailscaleServePort: String(prefs.tailscaleServePort),
    lanEnabled: prefs.lanEnabled,
    lanPort: String(prefs.lanPort),
    apnsKeyId: prefs.apnsKeyId,
    apnsTeamId: prefs.apnsTeamId,
  };
}
