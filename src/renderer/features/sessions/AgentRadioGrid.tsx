import type { KeyboardEvent } from "react";
import type { AgentKind } from "../../../shared/agentKind";
import { AGENT_LABELS } from "../../../shared/agentLabels";
import { agentKeybinding } from "../../../shared/keybindings/agentKeybinding";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";

interface Props {
  agents: readonly AgentKind[];
  value: AgentKind | undefined;
  disabled: boolean;
  onChange: (agent: AgentKind) => void;
  onKeyDown: (event: KeyboardEvent) => void;
}

/** The New Session agent picker: one radio per installed agent, each labeled with its Choose shortcut. */
export function AgentRadioGrid({ agents, value, disabled, onChange, onKeyDown }: Props) {
  const hint = useKeybindingHints();
  return (
    <fieldset className="new-session-agents" disabled={disabled}>
      <legend>Agent</legend>
      {agents.length === 0 && <div className="new-session-config-note">No ACP agents installed</div>}
      {agents.map((kind) => {
        const { shortcut, keys } = hint(agentKeybinding[kind]);
        return (
          <label key={kind} className="new-session-agent">
            <input
              type="radio"
              name="new-session-agent"
              value={kind}
              checked={kind === value}
              aria-keyshortcuts={keys}
              onChange={() => onChange(kind)}
              onKeyDown={onKeyDown}
            />
            <span className="new-session-agent-name">{AGENT_LABELS[kind]}</span>
            {shortcut && <kbd className="new-session-agent-key">{shortcut}</kbd>}
          </label>
        );
      })}
    </fieldset>
  );
}
