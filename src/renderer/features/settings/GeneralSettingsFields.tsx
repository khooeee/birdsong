import type { SettingsFieldsProps } from "./SettingsFieldsProps";

export function GeneralSettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  return (
    <>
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
    </>
  );
}
