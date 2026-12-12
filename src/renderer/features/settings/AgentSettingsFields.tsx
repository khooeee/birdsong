import { useId } from "react";
import { AgentOrderList } from "./AgentOrderList";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";

export function AgentSettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  const questionsNoteId = useId();

  return (
    <>
      <div className="settings-field">
        <label data-settings-search="Agent permissions">
          When an agent asks to run a tool or edit a file
          <select
            value={draft.askAgentPermissions ? "ask" : "auto"}
            disabled={busy}
            onChange={(e) => onChange({ askAgentPermissions: e.target.value === "ask" })}
          >
            <option value="auto">Auto-approve</option>
            <option value="ask">Ask me</option>
          </select>
        </label>
      </div>
      <div className="settings-check-with-note">
        <label className="modal-check">
          <input
            type="checkbox"
            aria-describedby={questionsNoteId}
            checked={draft.agentQuestions}
            disabled={busy}
            onChange={(e) => onChange({ agentQuestions: e.target.checked })}
          />
          Let agents use AskUserQuestion tool
        </label>
        <div className="settings-note" id={questionsNoteId}>
          A session waits until you answer or skip. Grok always asks, even when this is off. Changes reach a session
          when its agent restarts.
        </div>
      </div>
      <AgentOrderList draft={draft} busy={busy} onChange={onChange} />
    </>
  );
}
