import { useId } from "react";
import { remoteComputer } from "../computers/remoteComputer";
import { SandboxSettingsFields } from "./SandboxSettingsFields";
import { ModalSelect } from "../modals/ModalSelect";
import { AgentOrderList } from "./AgentOrderList";
import { SettingsCard } from "./SettingsCard";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";

export function AgentSettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  const questionsNoteId = useId();
  const autoContinueNoteId = useId();

  return (
    <>
      <SettingsCard title="Permissions and questions">
        <div className="settings-field">
          <label data-settings-search="Agent permissions">
            When an agent asks to run a tool or edit a file
            <ModalSelect
              value={draft.askAgentPermissions ? "ask" : "auto"}
              disabled={busy}
              onChange={(e) => onChange({ askAgentPermissions: e.target.value === "ask" })}
            >
              <option value="auto">Auto-approve</option>
              <option value="ask">Ask me</option>
            </ModalSelect>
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
      </SettingsCard>
      <SettingsCard title="Agent order">
        <div className="settings-check-with-note">
          <label className="modal-check">
            <input
              type="checkbox"
              aria-describedby={autoContinueNoteId}
              checked={draft.autoContinue}
              disabled={busy}
              onChange={(e) => onChange({ autoContinue: e.target.checked })}
            />
            Auto continue
          </label>
          <div className="settings-note" id={autoContinueNoteId}>
            When an agent hits its usage limit, the session moves to the first agent checked below that has quota and
            keeps working. If none has, or the limit resets within 10 minutes, it waits for the reset.
          </div>
        </div>
        <AgentOrderList draft={draft} busy={busy} onChange={onChange} />
      </SettingsCard>
      {remoteComputer === null && <SandboxSettingsFields draft={draft} busy={busy} onChange={onChange} />}
    </>
  );
}
