import type { AgentKind } from "../../shared/agentKind";
import type { SessionModelConfig } from "../../shared/session";
import { getAppSettings, patchAppSettings } from "../appSettings";

/**
 * Save the model, effort and speed `agent` was created with; the next state file write persists them.
 * A model without speeds keeps the last speed for the next model that has them.
 */
export function rememberAgentConfig(agent: AgentKind, config: SessionModelConfig | null): void {
  if (!config) return;
  const last = getAppSettings().lastAgentConfig;
  const speedValue = config.speedValue ?? last?.[agent]?.speedValue;
  patchAppSettings({ lastAgentConfig: { ...last, [agent]: { ...config, speedValue } } });
}
