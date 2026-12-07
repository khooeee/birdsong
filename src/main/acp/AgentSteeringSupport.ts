import type { AgentKind } from "../../shared/agentKind";
import { getAppSettings, patchAppSettings } from "../appSettings";

/**
 * Whether each agent kind steered on its last ACP connection, persisted in
 * settings so the New Session picker can badge agents before they connect.
 * Every connection overwrites its kind, so an agent that gains or loses
 * steering corrects the badge on next connect.
 */
export class AgentSteeringSupport {
  /** Returns true when the persisted answer changed. */
  record(agent: AgentKind, supported: boolean): boolean {
    const current = getAppSettings().agentSteering;
    if (current[agent] === supported) return false;
    patchAppSettings({ agentSteering: { ...current, [agent]: supported } });
    return true;
  }
}
