import { isMac } from "../shortcuts/isMac";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";
import { TerminalCommandFields } from "./TerminalCommandFields";

export function GeneralSettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  return (
    <>
      <div className="settings-check-with-note">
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
      </div>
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
      <div className="settings-field">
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
      </div>
      {isMac && <TerminalCommandFields busy={busy} />}
      <div className="settings-field">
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
      </div>
    </>
  );
}
