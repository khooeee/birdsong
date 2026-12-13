import { AGENT_KINDS } from "./agentKind";
import { snoozePreferences } from "./snoozePreferences";
import type { AppSettings } from "./appSettings";

export function defaultAppSettings(): AppSettings {
  return {
    keybindings: {},
    zenMode: true,
    soundEnabled: true,
    promptSuggestions: true,
    askAgentPermissions: false,
    agentQuestions: false,
    railWidth: 160,
    railMode: "sessions",
    explorerWidth: 240,
    editorWordWrap: false,
    rightRailWidth: 320,
    lastAgent: "claude",
    agentOrder: [...AGENT_KINDS],
    lastCwd: "",
    recentCwds: [],
    lastPin: false,
    lastMcpServersOff: [],
    lastAgentConfig: {},
    agentSteering: {},
    homeCwd: "",
    homeAgent: "claude",
    pinOnSend: false,
    sessionListMax: 200,
    snoozeTypes: snoozePreferences(),
    snoozeNextDayEnabled: false,
    snoozeNextDayTime: "09:00",
    voiceName: "Jarrah",
    voiceLanguage: "English",
    voiceTurnDetection: "default",
    voiceIdleMinutes: 10,
    otlpEndpoint: "",
    remoteEnabled: false,
    controlPort: 7443,
    tailscaleServePort: 8443,
    apnsKeyId: "",
    apnsTeamId: "",
  };
}
