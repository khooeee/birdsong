import { AGENT_KINDS } from "./agentKind";
import { historyLimits } from "./historyLimits";
import { parseAutoContinueAgents } from "./parseAutoContinueAgents";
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
    autoContinue: false,
    autoContinueAgents: parseAutoContinueAgents(),
    lastCwd: "",
    recentCwds: [],
    lastPin: false,
    lastMcpServersOff: [],
    lastAgentConfig: {},
    agentSteering: {},
    homeCwd: "",
    homeAgent: "claude",
    pinOnSend: false,
    resumeOnLaunch: false,
    sessionListMax: 200,
    ...historyLimits.parse(),
    snoozeTypes: snoozePreferences(),
    snoozeNextDayEnabled: false,
    snoozeNextDayTime: "09:00",
    voiceName: "Jarrah",
    voiceLanguage: "English",
    voiceIdleMinutes: 10,
    otlpEndpoint: "",
    remoteEnabled: false,
    controlPort: 8443,
    tailscaleServePort: 8443,
    lanEnabled: false,
    lanPort: 7443,
    cores3DeviceId: "",
    apnsKeyId: "",
    apnsTeamId: "",
  };
}
