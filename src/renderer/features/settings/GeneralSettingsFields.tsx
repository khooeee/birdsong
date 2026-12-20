import type { SettingsFieldsProps } from "./SettingsFieldsProps";

export function GeneralSettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  return (
    <>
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
        <div className="settings-note">Sending a message also cancels the session’s snooze.</div>
      </div>
      <div className="settings-check-with-note">
        <label className="modal-check">
          <input
            type="checkbox"
            checked={draft.resumeOnLaunch}
            disabled={busy}
            onChange={(e) => onChange({ resumeOnLaunch: e.target.checked })}
          />
          Resume interrupted sessions when Birdsong opens
        </label>
        <div className="settings-note">Chats still running when you quit carry on by themselves.</div>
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
    </>
  );
}
