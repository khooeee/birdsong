import { useState, type DragEvent } from "react";
import { snoozePreferences } from "../../../shared/snoozePreferences";
import { SNOOZE_TYPES } from "../../../shared/snoozeTypes";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";
import "./snoozeTypeList.css";

const catalog = new Map(SNOOZE_TYPES.map((entry) => [entry.type, entry]));
const defaults = snoozePreferences();

function TimeDefaults({ draft, busy, typeEnabled, onChange }: SettingsFieldsProps & { typeEnabled: boolean }) {
  const locked = busy || !typeEnabled;
  return (
    <div className="snooze-time-defaults">
      <h3>Time defaults</h3>
      <label className="modal-check">
        <input type="checkbox" checked={draft.snoozeNextDayEnabled} disabled={locked}
          onChange={(event) => onChange({ snoozeNextDayEnabled: event.target.checked })} />
        Use a set time for next-day snoozes
      </label>
      <label>
        Re-pin time (local time)
        <input type="time" value={draft.snoozeNextDayTime} disabled={locked || !draft.snoozeNextDayEnabled}
          onChange={(event) => onChange({ snoozeNextDayTime: event.target.value })} />
      </label>
    </div>
  );
}

export function SnoozeTypeList({ draft, busy, onChange }: SettingsFieldsProps) {
  const { snoozeTypes } = draft;
  const [drag, setDrag] = useState<number>();
  const [before, setBefore] = useState<number>();
  const isDefault = snoozeTypes.every((entry, index) =>
    entry.type === defaults[index]?.type && entry.enabled === defaults[index]?.enabled);

  function move(from: number, to: number) {
    if (busy || from === to || to < 0 || to >= snoozeTypes.length) return;
    onChange({ snoozeTypes: snoozeTypes.toSpliced(from, 1).toSpliced(to, 0, snoozeTypes[from]) });
  }

  function position(event: DragEvent, index: number) {
    const { top, height } = event.currentTarget.getBoundingClientRect();
    return event.clientY < top + height / 2 ? index : index + 1;
  }

  function clearDrag() {
    setDrag(undefined);
    setBefore(undefined);
  }

  return (
    <div className="settings-field">
      <h3>Snooze types</h3>
      <div className="settings-note">
        Choose what appears in Snooze, workflows and MCP. Drag to reorder. The first available type is the default.
        Turning a type off keeps existing snoozes and workflows working.
      </div>
      <ul className="snooze-types">
        {snoozeTypes.map(({ type, enabled }, index) => {
          const { label, workflow } = catalog.get(type)!;
          return (
            <li key={type} className={before === index ? "drop-above" :
              before === snoozeTypes.length && index === before - 1 ? "drop-below" : undefined}
              onDragOver={(event) => {
                if (drag === undefined) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                setBefore(position(event, index));
              }}
              onDrop={(event) => {
                if (drag === undefined) return;
                event.preventDefault();
                const target = position(event, index);
                move(drag, target > drag ? target - 1 : target);
                clearDrag();
              }}>
              <button type="button" draggable={!busy} disabled={busy} className="snooze-grip"
                aria-label={`Reorder ${label} with the up and down arrows`}
                data-tooltip="Drag or use ↑ and ↓ to reorder"
                onKeyDown={(event) => {
                  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                  event.preventDefault();
                  move(index, index + (event.key === "ArrowUp" ? -1 : 1));
                }}
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", type);
                  setDrag(index);
                }}
                onDragEnd={clearDrag}>⠿</button>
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
            </li>
          );
        })}
      </ul>
      <button type="button" className="btn" disabled={busy || isDefault} onClick={() => onChange({ snoozeTypes: defaults })}>
        Reset to Defaults
      </button>
    </div>
  );
}
