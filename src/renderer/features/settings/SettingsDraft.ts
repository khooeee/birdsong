import type { SnoozePreference } from "../../../shared/snoozePreferences";
import type { KeybindingOverrides } from "../../../shared/keybindings/keybindings";
import type { AgentKind } from "../../../shared/agentKind";
import type { HistoryLimits } from "../../../shared/historyLimits";
import type { VoicePreferences } from "../../../shared/voicePreferences";

/** Settings modal form state; number fields stay text while typing. */
export type SettingsDraft = HistoryLimits & {
  keybindings: KeybindingOverrides | null;
  soundEnabled: boolean;
  promptSuggestions: boolean;
  askAgentPermissions: boolean;
  agentQuestions: boolean;
  pinOnSend: boolean;
  resumeOnLaunch: boolean;
  sessionListMax: string;
  snoozeNextDayEnabled: boolean;
  snoozeTypes: SnoozePreference[];
  snoozeNextDayTime: string;
  homeCwd: string;
  homeAgent: AgentKind;
  /** Installed agents first, in the user's order, then every other agent. */
  agentOrder: AgentKind[];
  autoContinue: boolean;
  autoContinueAgents: AgentKind[];
  /** mcp.json text; null until edited, so an untouched box keeps the file. */
  mcpServers: string | null;
  /** null until edited, so an untouched field keeps the saved key. */
  voiceKey: string | null;
  /** Null until edited. A call can save a memory while Settings is open. */
  voicePreferences: VoicePreferences | null;
  voiceName: string;
  voiceLanguage: string;
  voiceIdleMinutes: string;
  otlpEndpoint: string;
  remoteEnabled: boolean;
  controlPort: string;
  tailscaleServePort: string;
  lanEnabled: boolean;
  lanPort: string;
  apnsKeyId: string;
  apnsTeamId: string;
};
