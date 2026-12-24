import { snoozePreferences } from "./snoozePreferences";
import type { AppSettings } from "./appSettings";
import { AGENT_KINDS, type AgentKind } from "./agentKind";
import { parseKeybindingOverrides } from "./keybindings/parseKeybindingOverrides";
import { parseAgentOrder } from "./agentOrder";
import { parseAutoContinueAgents } from "./parseAutoContinueAgents";
import { defaultAppSettings } from "./defaultAppSettings";
import { historyLimits } from "./historyLimits";
import { isLocalTime } from "./isLocalTime";
import { isRecord } from "./isRecord";
import { parseOtlpEndpoint } from "./parseOtlpEndpoint";
import { readNameList } from "./readNameList";

/** Keep only known agents with a boolean answer from a saved settings file. */
function parseAgentSteering(value: unknown): Partial<Record<AgentKind, boolean>> {
  if (!isRecord(value)) return {};
  return Object.fromEntries(
    AGENT_KINDS.filter((kind) => typeof value[kind] === "boolean").map((kind) => [kind, value[kind]]),
  );
}

export function mergeAppSettings(partial?: Partial<AppSettings> | null): AppSettings {
  const defaults = defaultAppSettings();
  return {
    ...defaults,
    ...partial,
    ...historyLimits.parse(partial),
    keybindings: parseKeybindingOverrides(partial?.keybindings) ?? {},
    agentSteering: parseAgentSteering(partial?.agentSteering),
    lastMcpServersOff: readNameList(partial?.lastMcpServersOff) ?? [],
    askAgentPermissions: partial?.askAgentPermissions === true,
    agentQuestions: partial?.agentQuestions === true,
    pinOnSend: partial?.pinOnSend === true,
    resumeOnLaunch: partial?.resumeOnLaunch === true,
    otlpEndpoint: parseOtlpEndpoint(partial?.otlpEndpoint) ?? defaults.otlpEndpoint,
    agentOrder: parseAgentOrder(partial?.agentOrder),
    autoContinue: partial?.autoContinue === true,
    autoContinueAgents: parseAutoContinueAgents(partial?.autoContinueAgents),
    snoozeTypes: snoozePreferences(partial?.snoozeTypes),
    snoozeNextDayEnabled: partial?.snoozeNextDayEnabled === true,
    snoozeNextDayTime: isLocalTime(partial?.snoozeNextDayTime) ? partial.snoozeNextDayTime : defaults.snoozeNextDayTime,
    lanEnabled: partial?.lanEnabled === true,
  };
}
