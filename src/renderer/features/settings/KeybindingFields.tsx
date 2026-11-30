import { Fragment, useLayoutEffect, useState, type KeyboardEvent } from "react";
import {
  bindingDefinition, bindingScope, keybindingIds, platformLabels,
  type KeybindingId, type KeybindingOverrides, type KeybindingPlatform,
} from "../../../shared/keybindings/keybindings";
import { keybindingLabel } from "../../../shared/keybindings/keybindingLabel";
import { resolveKeybinding } from "../../../shared/keybindings/resolveKeybinding";
import { keybindingError, validKeybindingChord } from "../../../shared/keybindings/validateKeybindings";
import { chordFromEvent } from "../shortcuts/desktopKeybindings";
import { matchesKeybindingFilter } from "./matchesKeybindingFilter";
import "./keybindingFields.css";

const columns = ["mac", "ios", "desktop", "daylight"] as const;
const scopeLabels = { all: "", files: "Files", sessions: "Sessions", diff: "Diff", "session-or-diff": "Sessions and Diff" };

type Cell = { id: KeybindingId; platform: KeybindingPlatform };

export function KeybindingFields({ bindings, busy, onChange }: {
  bindings: KeybindingOverrides;
  busy: boolean;
  onChange: (bindings: KeybindingOverrides) => void;
}) {
  const [filter, setFilter] = useState("");
  const [recording, setRecording] = useState<Cell | null>(null);
  const [error, setError] = useState<string>();
  const isRecording = recording !== null;
  useLayoutEffect(() => {
    if (!isRecording) return;
    window.birdsong.setKeybindingRecording(true);
    return () => window.birdsong.setKeybindingRecording(false);
  }, [isRecording]);

  const stopRecording = () => {
    setRecording(null);
    setError(undefined);
  };

  const change = ({ id, platform }: Cell, value: string | null | undefined) => {
    const next = { ...bindings };
    const overrides = { ...next[platform] };
    if (value === undefined) delete overrides[id];
    else overrides[id] = value;
    if (Object.keys(overrides).length) next[platform] = overrides;
    else delete next[platform];
    onChange(next);
    stopRecording();
  };

  const record = (event: KeyboardEvent, cell: Cell) => {
    const chord = chordFromEvent(event.nativeEvent);
    if (chord === "Tab" || chord === "Shift+Tab") return;
    event.stopPropagation();
    event.preventDefault();
    if (chord === "Escape") {
      stopRecording();
      return;
    }
    if (event.repeat || event.nativeEvent.isComposing || ["Alt", "AltGraph", "Control", "Meta", "Shift"].includes(event.key)) return;
    if (!chord || !validKeybindingChord(cell.id, cell.platform, chord)) {
      setError(`This combination is reserved or unsupported on ${platformLabels[cell.platform]}. Try another shortcut or press Escape.`);
      return;
    }
    change(cell, chord);
  };

  const conflict = keybindingError(bindings);
  const rows = keybindingIds.map((id) => {
    const { label } = bindingDefinition(id);
    const cells = columns.map((platform) => {
      const scope = bindingScope(id, platform);
      return {
        platform,
        supported: scope !== undefined,
        view: scope ? scopeLabels[scope] : "",
        keys: keybindingLabel(resolveKeybinding(id, bindings, platform), platform),
      };
    });
    return { id, label, cells };
  }).filter(({ label, cells }) => {
    const supported = cells.filter((cell) => cell.supported);
    const details = supported.map(({ platform, view, keys }) =>
      `${platformLabels[platform]} ${view} ${keys ? "" : "Unassigned"}`,
    ).join(" ");
    return matchesKeybindingFilter(filter, `${label} ${details}`, supported.map(({ keys }) => keys));
  });

  return (
    <div className="settings-fields keybinding-fields">
      <p className="settings-note keybinding-note">
        Select a cell and press the shortcut for that platform. Android and iOS bindings sync to paired devices on save.
      </p>
      <div className="keybinding-toolbar">
        <input
          type="search"
          aria-label="Filter keybindings"
          placeholder="Filter keybindings…"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        />
        <button type="button" className="btn" disabled={busy || !Object.keys(bindings).length} onClick={() => onChange({})}>
          Reset All
        </button>
      </div>
      {(error || conflict) && <div className="keybinding-error settings-warning" role="alert">{error ?? conflict}</div>}
      {rows.length === 0 ? <p className="settings-note keybinding-note" role="status">No keybindings match your search.</p> : (
        <div className="keybinding-table-wrap">
          <table className="keybinding-table" aria-label="Keyboard shortcuts by platform">
            <thead>
              <tr>
                <th scope="col">Command</th>
                {columns.map((platform) => <th key={platform} scope="col">{platformLabels[platform]}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ id, label, cells }) => (
                <tr key={id} className="keybinding-row">
                  <th scope="row">{label}</th>
                  {cells.map(({ platform, supported, view, keys }) => {
                    if (!supported) return <td key={platform} className="settings-note">N/A</td>;
                    const cell = { id, platform };
                    const active = recording?.id === id && recording.platform === platform;
                    const platformLabel = platformLabels[platform];
                    return (
                      <td key={platform} onBlur={(event) => {
                        if (active && !event.currentTarget.contains(event.relatedTarget)) stopRecording();
                      }}>
                        <button
                          type="button"
                          className="btn keybinding-record"
                          disabled={busy}
                          aria-label={`${label} on ${platformLabel}, ${active ? "recording" : keys || "unassigned"}`}
                          onClick={(event) => {
                            event.currentTarget.focus();
                            setRecording(cell);
                            setError(undefined);
                          }}
                          onKeyDown={(event) => { if (active) record(event, cell); }}
                        >
                          {(active ? "Press keys…" : keys || "Unassigned").split(/(?<=\+)/).map((part, index) => (
                            <Fragment key={index}>
                              {part}{part.endsWith("+") && <wbr />}
                            </Fragment>
                          ))}
                        </button>
                        {view && <div className="keybinding-scope settings-note">{view}</div>}
                        {active && (
                          <div className="keybinding-actions">
                            <button type="button" className="btn" disabled={busy || bindings[platform]?.[id] === null}
                              onClick={() => change(cell, null)}>Clear</button>
                            <button type="button" className="btn" disabled={busy || bindings[platform]?.[id] === undefined}
                              onClick={() => change(cell, undefined)}>Reset</button>
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
