import type { KeybindingOverrides } from "../../../shared/keybindings/keybindings";
import type { AgentKind } from "../../../shared/agentKind";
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
  snoozeNextDayTime: string;
  homeCwd: string;
  homeAgent: AgentKind;
  /** mcp.json text; null until edited, so an untouched box keeps the file. */
  mcpServers: string | null;
  /** null until edited, so an untouched field keeps the saved key. */
  voiceKey: string | null;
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
