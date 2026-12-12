import type { KeyboardEvent } from "react";
import type { AgentKind } from "../../../shared/agentKind";
import { AGENT_LABELS } from "../../../shared/agentLabels";

interface Props {
  agents: readonly AgentKind[];
  value: AgentKind | undefined;
  /** Last-known steering per agent; absent kinds have not connected yet, so no accent. */
  steering: Partial<Record<AgentKind, boolean>>;
  disabled: boolean;
  onChange: (agent: AgentKind) => void;
  onKeyDown: (event: KeyboardEvent) => void;
}

/** The New Session agent picker: one radio per installed agent. */
export function AgentRadioGrid({ agents, value, steering, disabled, onChange, onKeyDown }: Props) {
  const known = agents.some((kind) => steering[kind] !== undefined);
  return (
    <fieldset className="new-session-agents" disabled={disabled}>
      <legend>Agent</legend>
      {agents.length === 0 && <div className="new-session-config-note">No ACP agents installed</div>}
      {agents.map((kind) => {
        const title = steering[kind] === true
          ? "Steers a running turn: a message sent while it works is injected mid-turn"
          : steering[kind] === false
            ? "Queues behind a running turn: a message sent while it works waits as its own turn"
            : undefined;
        return (
          <label key={kind} className="new-session-agent">
            <input
              type="radio"
              name="new-session-agent"
              value={kind}
              checked={kind === value}
              onChange={() => onChange(kind)}
              onKeyDown={onKeyDown}
            />
            <span className={steering[kind] ? "new-session-agent-name steers" : "new-session-agent-name"} title={title}>
              {AGENT_LABELS[kind]}
            </span>
          </label>
        );
      })}
      {known && (
        <div className="new-session-agent-legend">
          <span className="new-session-agent-legend-item">
            <span className="new-session-agent-swatch steers" aria-hidden="true" />
            Steers
          </span>
          <span className="new-session-agent-legend-item">
            <span className="new-session-agent-swatch" aria-hidden="true" />
            Queues
          </span>
        </div>
      )}
    </fieldset>
  );
}
