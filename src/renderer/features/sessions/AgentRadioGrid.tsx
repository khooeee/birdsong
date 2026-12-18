import type { KeyboardEvent } from "react";
import type { AgentKind } from "../../../shared/agentKind";
import { AgentSteeringLegend } from "./AgentSteeringLegend";
import { AgentSteeringName } from "./AgentSteeringName";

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
  return (
    <fieldset className="new-session-agents" disabled={disabled}>
      <legend>Agent</legend>
      {agents.length === 0 && <div className="new-session-config-note">No ACP agents installed</div>}
      {agents.map((kind) => (
        <label key={kind} className="new-session-agent">
          <input
            type="radio"
            name="new-session-agent"
            value={kind}
            checked={kind === value}
            onChange={() => onChange(kind)}
            onKeyDown={onKeyDown}
          />
          <AgentSteeringName agent={kind} steers={steering[kind]} />
        </label>
      ))}
      <AgentSteeringLegend agents={agents} steering={steering} />
    </fieldset>
  );
}
