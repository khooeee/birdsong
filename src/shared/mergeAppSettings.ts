import { snoozePreferences } from "./snoozePreferences";
import type { AppSettings } from "./appSettings";
import { AGENT_KINDS, type AgentKind } from "./agentKind";
import { parseKeybindingOverrides } from "./keybindings/parseKeybindingOverrides";
import { parseAgentOrder } from "./agentOrder";
import { defaultAppSettings } from "./defaultAppSettings";
import { isLocalTime } from "./isLocalTime";
import { parseOtlpEndpoint } from "./parseOtlpEndpoint";
import { readNameList } from "./readNameList";
import { VOICE_TURN_DETECTIONS, type VoiceTurnDetection } from "./voiceTurnDetection";

/** Keep only known agents with a boolean answer from a saved settings file. */
function parseAgentSteering(value: unknown): Partial<Record<AgentKind, boolean>> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const saved = value as Record<string, unknown>;
  return Object.fromEntries(
    AGENT_KINDS.filter((kind) => typeof saved[kind] === "boolean").map((kind) => [kind, saved[kind]]),
  );
}

export function mergeAppSettings(partial?: Partial<AppSettings> | null): AppSettings {
  const defaults = defaultAppSettings();
  return {
    ...defaults,
    ...partial,
    keybindings: parseKeybindingOverrides(partial?.keybindings) ?? {},
    agentSteering: parseAgentSteering(partial?.agentSteering),
    lastMcpServersOff: readNameList(partial?.lastMcpServersOff) ?? [],
    askAgentPermissions: partial?.askAgentPermissions === true,
    agentQuestions: partial?.agentQuestions === true,
    pinOnSend: partial?.pinOnSend === true,
    otlpEndpoint: parseOtlpEndpoint(partial?.otlpEndpoint) ?? defaults.otlpEndpoint,
    agentOrder: parseAgentOrder(partial?.agentOrder),
    snoozeTypes: snoozePreferences(partial?.snoozeTypes),
    snoozeNextDayEnabled: partial?.snoozeNextDayEnabled === true,
    snoozeNextDayTime: isLocalTime(partial?.snoozeNextDayTime) ? partial.snoozeNextDayTime : defaults.snoozeNextDayTime,
    voiceTurnDetection: VOICE_TURN_DETECTIONS.some((d) => d.value === partial?.voiceTurnDetection)
      ? (partial?.voiceTurnDetection as VoiceTurnDetection)
      : defaults.voiceTurnDetection,
  };
}
