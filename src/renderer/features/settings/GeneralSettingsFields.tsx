import type { SettingsFieldsProps } from "./SettingsFieldsProps";

/** Completion sound, prompt suggestions, and session limit. */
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
        Play a sound when a turn finishes or a reminder is due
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
    </>
  );
}
