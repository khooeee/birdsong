import type { AgentKind } from "../../shared/agentKind";
import type { SessionModelConfig } from "../../shared/session";
import { getAppSettings, patchAppSettings } from "../appSettings";

/** Save the model and effort `agent` was created with; the next state file write persists it. */
export function rememberAgentConfig(agent: AgentKind, config: SessionModelConfig | null): void {
  if (!config) return;
  patchAppSettings({ lastAgentConfig: { ...getAppSettings().lastAgentConfig, [agent]: config } });
}
