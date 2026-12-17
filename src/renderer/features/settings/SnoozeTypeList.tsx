import { snoozePreferences } from "../../../shared/snoozePreferences";
import { SNOOZE_TYPES } from "../../../shared/snoozeTypes";
import { ReorderList } from "./ReorderList";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";
import "./snoozeTypeList.css";

const catalog = new Map(SNOOZE_TYPES.map((entry) => [entry.type, entry]));
const defaults = snoozePreferences();

function TimeDefaults({ draft, busy, typeEnabled, onChange }: SettingsFieldsProps & { typeEnabled: boolean }) {
  const locked = busy || !typeEnabled;
  return (
    <div className="snooze-time-defaults">
      <label className="modal-check">
        <input type="checkbox" checked={draft.snoozeNextDayEnabled} disabled={locked}
          onChange={(event) => onChange({ snoozeNextDayEnabled: event.target.checked })} />
        Use a set time for next-day snoozes
      </label>
      <input type="time" aria-label="Re-pin time" value={draft.snoozeNextDayTime}
        disabled={locked || !draft.snoozeNextDayEnabled}
        onChange={(event) => onChange({ snoozeNextDayTime: event.target.value })} />
    </div>
  );
}

export function SnoozeTypeList({ draft, busy, onChange }: SettingsFieldsProps) {
  const { snoozeTypes } = draft;
  const isDefault = snoozeTypes.every((entry, index) =>
    entry.type === defaults[index]?.type && entry.enabled === defaults[index]?.enabled);

  return (
    <div className="settings-field">
      <h3>Snooze types</h3>
      <div className="settings-note">
        Choose what appears in Snooze, workflows and MCP. Drag to reorder. The first available type is the default.
        Turning a type off keeps existing snoozes and workflows working.
      </div>
      <ReorderList className="snooze-types" items={snoozeTypes} disabled={busy}
        itemKey={({ type }) => type} itemLabel={({ type }) => catalog.get(type)!.label}
        onReorder={(next) => onChange({ snoozeTypes: next })}>
        {({ type, enabled }, index) => {
          const { label, workflow } = catalog.get(type)!;
          return (
            <>
              <label className="modal-check">
                <input type="checkbox" checked={enabled} disabled={busy}
                  onChange={(event) => onChange({
                    snoozeTypes: snoozeTypes.with(index, { type, enabled: event.target.checked }),
                  })} />
                {label}
              </label>
              {!workflow && <span>Unavailable in workflows</span>}
              {type === "time" && (
                <TimeDefaults draft={draft} busy={busy} typeEnabled={enabled} onChange={onChange} />
              )}
            </>
          );
        }}
      </ReorderList>
      <button type="button" className="btn" disabled={busy || isDefault} onClick={() => onChange({ snoozeTypes: defaults })}>
        Reset to Defaults
      </button>
    </div>
  );
}
