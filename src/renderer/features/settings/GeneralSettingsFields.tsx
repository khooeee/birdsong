import { CheckField } from "../modals/CheckField";
import { HistorySettingsFields } from "./HistorySettingsFields";
import { SettingsCard } from "./SettingsCard";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";

export function GeneralSettingsFields(fields: SettingsFieldsProps) {
  const { draft, busy, onChange } = fields;
  return (
    <>
      <SettingsCard title="Sessions">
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
          <CheckField checked={draft.pinOnSend} disabled={busy}
            onChange={(pinOnSend) => onChange({ pinOnSend })}>
            Pin a session when I send it a message
          </CheckField>
          <div className="settings-note">Sending a message also cancels the session’s snooze.</div>
        </div>
        <CheckField checked={draft.resumeOnLaunch} disabled={busy}
          onChange={(resumeOnLaunch) => onChange({ resumeOnLaunch })}>
          Resume interrupted sessions when Birdsong opens
        </CheckField>
      </SettingsCard>
      <SettingsCard title="After a turn">
        <CheckField checked={draft.soundEnabled} disabled={busy}
          onChange={(soundEnabled) => onChange({ soundEnabled })}>
          Play a sound when a turn finishes
        </CheckField>
        <CheckField checked={draft.promptSuggestions} disabled={busy}
          onChange={(promptSuggestions) => onChange({ promptSuggestions })}>
          Suggest the next prompt after a turn (Claude and Codex)
        </CheckField>
      </SettingsCard>
      <HistorySettingsFields {...fields} />
    </>
  );
}
