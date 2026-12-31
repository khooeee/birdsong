import type { HistoryLimits } from "./historyLimits";
import type { SnoozePreference } from "./snoozePreferences";
import type { KeybindingOverrides } from "./keybindings/keybindings";
import type { AgentKind } from "./agentKind";
import type { RailMode } from "./railMode";
import type { SessionModelConfig } from "./session";

/** UI preferences persisted across portable settings and machine-local state. */
export interface AppSettings extends HistoryLimits {
  keybindings: KeybindingOverrides;
  zenMode: boolean;
  soundEnabled: boolean;
  /** Fill an empty composer with the next prompt Claude or Codex predicts after a turn. */
  promptSuggestions: boolean;
  /** Ask the user before agents run tools or edit files, instead of approving every request. */
  askAgentPermissions: boolean;
  /** Let agents stop and ask the user questions; Grok asks either way. */
  agentQuestions: boolean;
  railWidth: number;
  /** Main area shows the session's chat or its files. */
  railMode: RailMode;
  /** Width of the file explorer column in Files mode. */
  explorerWidth: number;
  /** Wrap long lines to the Files editor's width. */
  editorWordWrap: boolean;
  rightRailWidth: number;
  lastAgent: AgentKind;
  /** Agent order for Usage, Agent Health, New Session, Home and Continue with, on every device. */
  agentOrder: AgentKind[];
  /** When an agent hits its usage limit, move the session to the next of `autoContinueAgents` that has quota. */
  autoContinue: boolean;
  /** Agents Auto continue may switch to; they are tried in `agentOrder`. */
  autoContinueAgents: AgentKind[];
  lastCwd: string;
  /** Session Folders picked in the new session modal, most recent first. */
  recentCwds: string[];
  lastPin: boolean;
  /** MCP servers turned off in the new session modal last time; every new session leaves them out. */
  lastMcpServersOff: string[];
  /** Model, effort and speed each agent last created a session with from the new session modal. */
  lastAgentConfig: Partial<Record<AgentKind, SessionModelConfig>>;
  /** Whether each agent steered on its last connection; absent until it first connects. */
  agentSteering: Partial<Record<AgentKind, boolean>>;
  /** Folder of the Home session at the top of the rail; empty turns Home off. */
  homeCwd: string;
  /** Agent the Home session runs. */
  homeAgent: AgentKind;
  /** A message the user sends pins the session and cancels any snooze. */
  pinOnSend: boolean;
  /** When Birdsong opens, send `resume` to sessions that quitting interrupted mid-turn. */
  resumeOnLaunch: boolean;
  /** Soft-close oldest rail sessions on startup when over this (0 = unlimited). */
  sessionListMax: number;
  /** Prefill new snoozes with tomorrow at the saved local time. */
  snoozeNextDayEnabled: boolean;
  snoozeTypes: SnoozePreference[];
  /** Local re-pin time in HH:mm, retained while the preference is off. */
  snoozeNextDayTime: string;
  /** Inworld TTS voice name. */
  voiceName: string;
  /** Language for speech recognition. */
  voiceLanguage: string;
  /** Turn voice off after this many minutes without speech; 0 or less never turns it off. */
  voiceIdleMinutes: number;
  /** OTLP/HTTP address that gets a trace of each agent turn; empty sends nothing. */
  otlpEndpoint: string;
  /** Accept control API requests that arrive through `tailscale serve` (the iOS app). */
  remoteEnabled: boolean;
  /** Fixed localhost port of the control API, so `tailscale serve` can point at it. */
  controlPort: number;
  /** HTTPS port advertised by `tailscale serve`. */
  tailscaleServePort: number;
  /** Also serve the mobile apps on the local network, over https with Birdsong's own certificate. */
  lanEnabled: boolean;
  /** HTTPS port on the local network. */
  lanPort: number;
  /** Bluetooth id this Mac gave the paired CoreS3; empty when none is paired. */
  cores3DeviceId: string;
  /** APNs auth key id. Empty disables iPhone turn alerts. */
  apnsKeyId: string;
  /** Apple Developer team id that owns the APNs key. */
  apnsTeamId: string;
}
