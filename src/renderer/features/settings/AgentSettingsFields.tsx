import { useId } from "react";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";

export function AgentSettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  const permissionsNoteId = useId();
  const questionsNoteId = useId();

  return (
    <>
      <div className="settings-field">
        <h3 className="settings-section">Agent permissions</h3>
        <label>
          When an agent asks to run a tool or edit a file
          <select
            aria-describedby={permissionsNoteId}
            value={draft.askAgentPermissions ? "ask" : "auto"}
            disabled={busy}
            onChange={(e) => onChange({ askAgentPermissions: e.target.value === "ask" })}
          >
            <option value="auto">Auto-approve</option>
            <option value="ask">Ask me</option>
          </select>
        </label>
        <div className="settings-note" id={permissionsNoteId}>
          Ask me waits for your answer on the Mac, iPhone or Daylight. Copilot, Antigravity and Muse switch when their
          agent restarts. Pi never asks.
        </div>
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
          Let agents ask questions
        </label>
        <div className="settings-note" id={questionsNoteId}>
          A session waits until you answer or skip. Grok always asks, even when this is off. Changes reach a session
          when its agent restarts.
        </div>
      </div>
    </>
  );
}
