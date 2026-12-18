import { useSyncExternalStore } from "react";
import { AGENT_KINDS, type AgentKind } from "../../../shared/agentKind";
import { AGENT_LABELS } from "../../../shared/agentLabels";
import { orderAgents } from "../../../shared/orderAgents";
import { AgentSteeringLegend } from "../sessions/AgentSteeringLegend";
import { AgentSteeringName } from "../sessions/AgentSteeringName";
import { useAvailableAgents } from "../sessions/useAvailableAgents";
import { getAppSettingsCache, subscribeAppSettings } from "./appSettingsCache";
import { ReorderList } from "./ReorderList";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";
import "./agentOrderList.css";

/** Installed agents in the saved order, with every other agent left after them. */
function place(order: readonly AgentKind[], installed: readonly AgentKind[]): AgentKind[] {
  const shown = new Set(installed);
  return [...installed, ...order.filter((kind) => !shown.has(kind))];
}

/** Drag list of installed agents at the bottom of Settings → Agent. */
export function AgentOrderList({ draft: { agentOrder }, busy, onChange }: SettingsFieldsProps) {
  const available = useAvailableAgents();
  const steering = useSyncExternalStore(subscribeAppSettings, () => getAppSettingsCache().agentSteering);
  const installed = available === null ? null : orderAgents(agentOrder, available);
  const isDefault = agentOrder.length === AGENT_KINDS.length
    && agentOrder.every((kind, index) => kind === AGENT_KINDS[index]);

  return (
    <div className="settings-field">
      <h3>Agent order</h3>
      <div className="settings-note">
        Installed agents, in the order used by Usage, Agent Health, New Session, Home and Continue with.
        Drag to reorder. Agents that are not installed stay at the end.
      </div>
      {installed === null && <div className="settings-note">Checking which agents are installed…</div>}
      {installed?.length === 0 && <div className="settings-note">No agents installed.</div>}
      {installed && installed.length > 0 && (
        <div>
          <ReorderList className="agent-order" items={installed} disabled={busy}
            itemKey={(kind) => kind} itemLabel={(kind) => AGENT_LABELS[kind]}
            onReorder={(next) => onChange({ agentOrder: place(agentOrder, next) })}>
            {(kind) => <AgentSteeringName agent={kind} steers={steering[kind]} />}
          </ReorderList>
          <AgentSteeringLegend agents={installed} steering={steering} />
        </div>
      )}
      <button type="button" className="btn" disabled={busy || isDefault}
        onClick={() => onChange({ agentOrder: [...AGENT_KINDS] })}>
        Reset to Defaults
      </button>
    </div>
  );
}
