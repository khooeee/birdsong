import { SnoozeTypeList } from "./SnoozeTypeList";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";

export function SnoozeSettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  return (
    <>
      <SnoozeTypeList draft={draft} busy={busy} onChange={onChange} />
      <h3>Time defaults</h3>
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
