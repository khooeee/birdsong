import type { SnoozePreference } from "../../../shared/snoozePreferences";
import type { KeybindingOverrides } from "../../../shared/keybindings/keybindings";
import type { AgentKind } from "../../../shared/agentKind";
import type { VoicePreferences } from "../../../shared/voicePreferences";
import type { VoiceReasoningEffort } from "../../../shared/voiceReasoningEffort";

/** Settings modal form state; number fields stay text while typing. */
export type SettingsDraft = {
  keybindings: KeybindingOverrides | null;
  soundEnabled: boolean;
  promptSuggestions: boolean;
  askAgentPermissions: boolean;
  agentQuestions: boolean;
  pinOnSend: boolean;
  sessionListMax: string;
  snoozeNextDayEnabled: boolean;
  snoozeTypes: SnoozePreference[];
  snoozeNextDayTime: string;
  homeCwd: string;
  homeAgent: AgentKind;
  /** Installed agents first, in the user's order, then every other agent. */
  agentOrder: AgentKind[];
  /** mcp.json text; null until edited, so an untouched box keeps the file. */
  mcpServers: string | null;
  /** null until edited, so an untouched field keeps the saved key. */
  voiceKey: string | null;
  /** Null until edited. A call can save a memory while Settings is open. */
  voicePreferences: VoicePreferences | null;
  voiceModel: string;
  voiceReasoning: VoiceReasoningEffort;
  voiceName: string;
  voiceLanguage: string;
  voiceIdleMinutes: string;
  otlpEndpoint: string;
  remoteEnabled: boolean;
  controlPort: string;
  tailscaleServePort: string;
  apnsKeyId: string;
  apnsTeamId: string;
};
