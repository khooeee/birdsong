import { Fragment, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  bindingDefinition, bindingScope, keybindingIds, platformLabels,
  type KeybindingId, type KeybindingOverrides, type KeybindingPlatform,
} from "../../../shared/keybindings/keybindings";
import { keybindingConflicts } from "../../../shared/keybindings/keybindingConflicts";
import { keybindingLabel } from "../../../shared/keybindings/keybindingLabel";
import { resolveKeybinding } from "../../../shared/keybindings/resolveKeybinding";
import { keybindingError, validKeybindingChord } from "../../../shared/keybindings/validateKeybindings";
import { isBareEscape } from "../shortcuts/isBareEscape";
import { chordFromEvent } from "../shortcuts/desktopKeybindings";
import { matchesKeybindingFilter } from "./matchesKeybindingFilter";
import "./keybindingFields.css";

const columns = ["mac", "ios", "desktop", "daylight"] as const;
const sections = ["Global", "Sessions", "Files"] as const;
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
  const recordButton = useRef<HTMLButtonElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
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

  const finishRecording = () => {
    recordButton.current?.focus();
    stopRecording();
  };

  const change = ({ id, platform }: Cell, value: string | null | undefined) => {
    const next = { ...bindings };
    const overrides = { ...next[platform] };
    if (value === undefined) delete overrides[id];
    else overrides[id] = value;
    if (Object.keys(overrides).length) next[platform] = overrides;
    else delete next[platform];
    onChange(next);
    finishRecording();
  };

  const record = (event: KeyboardEvent, cell: Cell) => {
    const chord = chordFromEvent(event.nativeEvent);
    if (chord === "Tab" || chord === "Shift+Tab") return;
    event.stopPropagation();
    event.preventDefault();
    if (event.repeat || event.nativeEvent.isComposing || ["Alt", "AltGraph", "Control", "Meta", "Shift"].includes(event.key)) return;
    if (!chord || !validKeybindingChord(cell.id, cell.platform, chord)) {
      setError(`This combination is reserved or unsupported on ${platformLabels[cell.platform]}. Try another shortcut or choose Cancel Recording.`);
      return;
    }
    change(cell, chord);
  };

  const conflict = keybindingError(bindings);
  const conflicting = new Map(columns.map((platform) => [
    platform,
    new Set([...keybindingConflicts(bindings, platform)].flatMap(({ first, second }) => [first, second])),
  ]));
  const rows = keybindingIds.map((id) => {
    const { label } = bindingDefinition(id);
    const cells = columns.map((platform) => {
      const scope = bindingScope(id, platform);
      return {
        platform,
        scope,
        view: scope ? scopeLabels[scope] : "",
        keys: keybindingLabel(resolveKeybinding(id, bindings, platform), platform),
      };
    });
    const supported = cells.filter(({ scope }) => scope !== undefined);
    const section = supported.some(({ scope }) => scope === "files") ? "Files"
      : supported.some(({ scope }) => scope !== "all") ? "Sessions" : "Global";
    const details = supported.map(({ platform, view, keys }) =>
      `${platformLabels[platform]} ${view} ${keys ? "" : "Unassigned"}`,
    ).join(" ");
    return { id, label, cells, section, details, keys: supported.map(({ keys }) => keys) };
  }).filter(({ label, section, details, keys }) =>
    matchesKeybindingFilter(filter, `${label} ${section} ${details}`, keys),
  );
  const groups = sections.map((section) => ({
    section,
    rows: rows.filter((row) => row.section === section),
  })).filter((group) => group.rows.length > 0);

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
        {recording && (
          <button
            ref={cancelButton}
            type="button"
            className="btn"
            aria-label="Cancel recording"
            disabled={busy}
            onClick={finishRecording}
            onBlur={(event) => {
              if (!recordButton.current?.closest("td")?.contains(event.relatedTarget)) stopRecording();
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") record(event, recording);
              if (chordFromEvent(event.nativeEvent) === "Tab") {
                event.preventDefault();
                recordButton.current?.focus();
              }
            }}
          >
            Cancel Recording
          </button>
        )}
      </div>
      {(error || conflict) && <div className="keybinding-error settings-warning" role="alert">{error ?? conflict}</div>}
      {rows.length === 0 ? <p className="settings-note keybinding-note" role="status">No keybindings match your search.</p> : (
        <div className="keybinding-table-wrap">
          <table className="keybinding-table" aria-label="Keyboard shortcuts by platform">
            <colgroup>
              <col className="keybinding-section-column" />
              <col className="keybinding-command-column" />
              <col span={columns.length} />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">Section</th>
                <th scope="col">Command</th>
                {columns.map((platform) => <th key={platform} scope="col">{platformLabels[platform]}</th>)}
              </tr>
            </thead>
            {groups.map(({ section, rows }) => (
              <tbody key={section}>
                {rows.map(({ id, label, cells }, index) => (
                  <tr key={id} className="keybinding-row">
                    {index === 0 && (
                      <th scope="rowgroup" rowSpan={rows.length}>
                        <span className="keybinding-section-label">{section}</span>
                      </th>
                    )}
                    <th scope="row">{label}</th>
                    {cells.map(({ platform, scope, view, keys }) => {
                      if (!scope) return <td key={platform} className="settings-note">N/A</td>;
                      const cell = { id, platform };
                      const active = recording?.id === id && recording.platform === platform;
                      const platformLabel = platformLabels[platform];
                      const hasConflict = conflicting.get(platform)?.has(id);
                      return (
                        <td
                          key={platform}
                          onBlur={(event) => {
                            if (active && event.relatedTarget !== cancelButton.current &&
                                !event.currentTarget.contains(event.relatedTarget)) stopRecording();
                          }}
                          onKeyDown={(event) => {
                            if (active && (event.target === recordButton.current || event.key === "Escape")) {
                              record(event, cell);
                            }
                          }}
                        >
                          <button
                            type="button"
                            className="btn keybinding-record"
                            ref={active ? recordButton : undefined}
                            disabled={busy}
                            title={`${view || "All views"}${hasConflict ? " · Conflicting shortcut" : ""}`}
                            aria-invalid={hasConflict || undefined}
                            aria-label={`${label} on ${platformLabel}, ${active ? "recording" : keys || "unassigned"}`}
                            onClick={(event) => {
                              event.currentTarget.focus();
                              setRecording(cell);
                              setError(undefined);
                            }}
                            onKeyDown={(event) => {
                              if (active && chordFromEvent(event.nativeEvent) === "Shift+Tab") {
                                event.preventDefault();
                                event.stopPropagation();
                                cancelButton.current?.focus();
                              } else if (!active && event.repeat && isBareEscape(event)) {
                                event.preventDefault();
                              }
                            }}
                          >
                            {(active ? "Press keys…" : keys || "Unassigned").split(/(?<=\+)/).map((part, index) => (
                              <Fragment key={index}>
                                {part}{part.endsWith("+") && <wbr />}
                              </Fragment>
                            ))}
                          </button>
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
            ))}
          </table>
        </div>
      )}
    </div>
  );
}
