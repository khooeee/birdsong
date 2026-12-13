import { useState, useSyncExternalStore, type DragEvent } from "react";
import { AGENT_KINDS, type AgentKind } from "../../../shared/agentKind";
import { AGENT_LABELS } from "../../../shared/agentLabels";
import { orderAgents } from "../../../shared/orderAgents";
import { useAvailableAgents } from "../sessions/useAvailableAgents";
import { getAppSettingsCache, subscribeAppSettings } from "./appSettingsCache";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";
import "./agentOrderList.css";

function steeringTitle(steers: boolean | undefined): string | undefined {
  if (steers === true) return "Steers a running turn: a message sent while it works is injected mid-turn";
  if (steers === false) return "Queues behind a running turn: a message sent while it works waits as its own turn";
  return undefined;
}

/** Installed agents in the saved order, with every other agent left after them. */
function place(order: readonly AgentKind[], installed: readonly AgentKind[]): AgentKind[] {
  const shown = new Set(installed);
  return [...installed, ...order.filter((kind) => !shown.has(kind))];
}

/** Drag list of installed agents at the bottom of Settings → Agent. */
export function AgentOrderList({ draft: { agentOrder }, busy, onChange }: SettingsFieldsProps) {
  const available = useAvailableAgents();
  const steering = useSyncExternalStore(subscribeAppSettings, () => getAppSettingsCache().agentSteering);
  const [drag, setDrag] = useState<number>();
  const [before, setBefore] = useState<number>();
  const installed = available === null ? null : orderAgents(agentOrder, available);
  const isDefault = agentOrder.length === AGENT_KINDS.length
    && agentOrder.every((kind, index) => kind === AGENT_KINDS[index]);

  function move(from: number, to: number) {
    if (!installed || busy || from === to || to < 0 || to >= installed.length) return;
    onChange({ agentOrder: place(agentOrder, installed.toSpliced(from, 1).toSpliced(to, 0, installed[from])) });
  }

  function position(event: DragEvent, index: number) {
    const { top, height } = event.currentTarget.getBoundingClientRect();
    return event.clientY < top + height / 2 ? index : index + 1;
  }

  function clearDrag() {
    setDrag(undefined);
    setBefore(undefined);
  }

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
          <ul className="agent-order">
            {installed.map((kind, index) => (
              <li key={kind} className={before === index ? "drop-above" :
                before === installed.length && index === before - 1 ? "drop-below" : undefined}
                onDragOver={(event) => {
                  if (drag === undefined) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  setBefore(position(event, index));
                }}
                onDrop={(event) => {
                  if (drag === undefined) return;
                  event.preventDefault();
                  const target = position(event, index);
                  move(drag, target > drag ? target - 1 : target);
                  clearDrag();
                }}>
                <button type="button" draggable={!busy} disabled={busy} className="agent-order-grip"
                  aria-label={`Reorder ${AGENT_LABELS[kind]} with the up and down arrows`}
                  data-tooltip="Drag or use ↑ and ↓ to reorder"
                  onKeyDown={(event) => {
                    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                    event.preventDefault();
                    move(index, index + (event.key === "ArrowUp" ? -1 : 1));
                  }}
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", kind);
                    setDrag(index);
                  }}
                  onDragEnd={clearDrag}>⠿</button>
                <span
                  className={steering[kind] ? "agent-order-name steers" : "agent-order-name"}
                  title={steeringTitle(steering[kind])}
                >
                  {AGENT_LABELS[kind]}
                </span>
              </li>
            ))}
          </ul>
          {installed.some((kind) => steering[kind] !== undefined) && (
            <div className="agent-order-legend">
              <span className="agent-order-legend-item">
                <span className="agent-order-swatch steers" aria-hidden="true" />
                Steers
              </span>
              <span className="agent-order-legend-item">
                <span className="agent-order-swatch" aria-hidden="true" />
                Queues
              </span>
            </div>
          )}
        </div>
      )}
      <button type="button" className="btn" disabled={busy || isDefault}
        onClick={() => onChange({ agentOrder: [...AGENT_KINDS] })}>
        Reset to Defaults
      </button>
    </div>
  );
}
