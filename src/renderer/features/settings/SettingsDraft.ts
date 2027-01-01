import type { Agent37Keys } from "../../../shared/agent37Keys";
import type { SnoozePreference } from "../../../shared/snoozePreferences";
import type { KeybindingOverrides } from "../../../shared/keybindings/keybindings";
import type { AgentKind } from "../../../shared/agentKind";
import type { HistoryLimits } from "../../../shared/historyLimits";
import type { SecretKeyInfo } from "../../../shared/secretKeyInfo";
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
  /** These load and save separately. Keep the last successful values if a later step fails. */
  sandboxKeyInfo?: Record<keyof Agent37Keys, boolean>;
  sandboxKeys?: Agent37Keys;
  savedMcpServers?: string;
  voiceKeyInfo?: SecretKeyInfo;
  savedVoicePreferences?: VoicePreferences;
  /** Null means no pending change, including when the user undoes an edit. */
  mcpServers: string | null;
  voiceKey: string | null;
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
