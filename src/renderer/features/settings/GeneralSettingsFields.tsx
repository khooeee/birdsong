import { isMac } from "../shortcuts/isMac";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";
import { TerminalCommandFields } from "./TerminalCommandFields";

export function GeneralSettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  return (
    <>
      <label className="modal-check">
        <input
          type="checkbox"
          checked={draft.pinOnSend}
          disabled={busy}
          onChange={(e) => onChange({ pinOnSend: e.target.checked })}
        />
        Pin a session when I send it a message
      </label>
      <div className="settings-note">Snoozed sessions stay snoozed.</div>
      <label className="modal-check">
        <input
          type="checkbox"
          checked={draft.soundEnabled}
          disabled={busy}
          onChange={(e) => onChange({ soundEnabled: e.target.checked })}
        />
        Play a sound when a turn finishes
      </label>
      <label className="modal-check">
        <input
          type="checkbox"
          checked={draft.promptSuggestions}
          disabled={busy}
          onChange={(e) => onChange({ promptSuggestions: e.target.checked })}
        />
        Suggest the next prompt after a turn (Claude and Codex)
      </label>
      <label>
        Max sessions in the list (0 = unlimited)
        <input
          type="number"
          min={0}
          value={draft.sessionListMax}
          disabled={busy}
          onChange={(e) => onChange({ sessionListMax: e.target.value })}
        />
      </label>
      <div className="settings-note">Oldest unpinned sessions close as new ones open.</div>
      <h3 className="settings-section">Agent permissions</h3>
      <label>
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
      <div className="settings-note">
        Ask me waits for your answer on the Mac, iPhone or Daylight. Copilot, Antigravity and Muse switch when their
        agent restarts. Pi never asks.
      </div>
      <label className="modal-check">
        <input
          type="checkbox"
          checked={draft.agentQuestions}
          disabled={busy}
          onChange={(e) => onChange({ agentQuestions: e.target.checked })}
        />
        Let agents ask questions
      </label>
      <div className="settings-note">
        A session waits until you answer or skip. Grok always asks, even when this is off. Changes reach a session
        when its agent restarts.
      </div>
      <h3 className="settings-section">Snooze</h3>
      <label className="modal-check">
        <input
          type="checkbox"
          checked={draft.snoozeNextDayEnabled}
          disabled={busy}
          onChange={(e) => onChange({ snoozeNextDayEnabled: e.target.checked })}
        />
        Use a set time for next-day snoozes
      </label>
      <label>
        Re-pin time (local time)
        <input
          type="time"
          value={draft.snoozeNextDayTime}
          disabled={busy || !draft.snoozeNextDayEnabled}
          onChange={(e) => onChange({ snoozeNextDayTime: e.target.value })}
        />
      </label>
      {isMac && <TerminalCommandFields busy={busy} />}
      <h3 className="settings-section">Traces</h3>
      <label>
        OpenTelemetry server
        <input
          type="text"
          value={draft.otlpEndpoint}
          placeholder="http://127.0.0.1:4318"
          disabled={busy}
          spellCheck={false}
          onChange={(e) => onChange({ otlpEndpoint: e.target.value })}
        />
      </label>
      <div className="settings-note">
        Sends each turn's timing, model, tool names and errors over OTLP. Prompts, replies, commands and file contents
        stay out. Leave empty to send nothing.
      </div>
    </>
  );
}
