import { useLayoutEffect, useState, type KeyboardEvent } from "react";
import {
  bindingDefinition, bindingScope, keybindingIds,
  type KeybindingId, type KeybindingOverrides,
} from "../../../shared/keybindings/keybindings";
import { keybindingLabel } from "../../../shared/keybindings/keybindingLabel";
import { resolveKeybinding } from "../../../shared/keybindings/resolveKeybinding";
import { keybindingError, validKeybindingChord } from "../../../shared/keybindings/validateKeybindings";
import { chordFromEvent, desktopPlatform } from "../shortcuts/desktopKeybindings";
import { matchesKeybindingFilter } from "./matchesKeybindingFilter";
import "./keybindingFields.css";

const scopes = { all: "", sessions: "Sessions", files: "Files", diff: "Diff", "session-or-diff": "Sessions and Diff" };

function assignedChord(id: KeybindingId, chord: string): string {
  const primary = desktopPlatform === "mac" ? "Meta" : "Control";
  const tokens = chord.split("+");
  if (!tokens.slice(0, -1).includes(primary)) return chord;
  const portable = ["Primary", ...tokens.filter((token) => token !== primary)].join("+");
  // Ctrl+Tab is usable on Linux and Daylight even though Cmd+Tab is reserved on Mac.
  return primary === "Control" && !validKeybindingChord(id, portable) ? chord : portable;
}

export function KeybindingFields({ bindings, busy, onChange }: {
  bindings: KeybindingOverrides;
  busy: boolean;
  onChange: (bindings: KeybindingOverrides) => void;
}) {
  const [filter, setFilter] = useState("");
  const [recording, setRecording] = useState<KeybindingId | null>(null);
  const [error, setError] = useState<string>();
  const isRecording = recording !== null;
  useLayoutEffect(() => {
    if (!isRecording) return;
    window.birdsong.setKeybindingRecording(true);
    return () => window.birdsong.setKeybindingRecording(false);
  }, [isRecording]);

  const record = (event: KeyboardEvent<HTMLButtonElement>, id: KeybindingId) => {
    if (recording !== id) return;
    event.stopPropagation();
    event.preventDefault();
    const chord = chordFromEvent(event.nativeEvent);
    if (chord === "Escape") {
      setRecording(null);
      setError(undefined);
      return;
    }
    if (event.repeat || event.nativeEvent.isComposing || ["Alt", "AltGraph", "Control", "Meta", "Shift"].includes(event.key)) return;
    const binding = chord && assignedChord(id, chord);
    if (!binding || !validKeybindingChord(id, binding)) {
      setError("This combination is reserved or unsupported. Try another shortcut or press Escape.");
      return;
    }
    onChange({ ...bindings, [id]: binding });
    setRecording(null);
    setError(undefined);
  };

  const reset = (id: KeybindingId) => {
    const next = { ...bindings };
    delete next[id];
    onChange(next);
  };
  const conflict = keybindingError(bindings);
  const rows = keybindingIds.map((id) => {
    const { label } = bindingDefinition(id);
    const desktop = bindingScope(id, desktopPlatform);
    const daylight = bindingScope(id, "daylight");
    const desktopContext = desktop && scopes[desktop];
    const daylightContext = daylight && scopes[daylight];
    const desktopKeys = desktop ? keybindingLabel(resolveKeybinding(id, bindings, desktopPlatform), desktopPlatform) : "";
    const daylightKeys = daylight ? keybindingLabel(resolveKeybinding(id, bindings, "daylight"), "daylight") : "";
    const displayed = desktop ? desktopKeys : daylightKeys;
    const devices = [
      desktop && (desktopContext ? `Desktop (${desktopContext})` : "Desktop"),
      daylight && (daylightContext ? `Daylight (${daylightContext})` : "Daylight"),
    ].filter(Boolean).join(" · ");
    return { id, label, displayed, devices, desktopKeys, daylightKeys, shared: !!desktop && !!daylight };
  }).filter(({ label, devices, displayed, desktopKeys, daylightKeys }) =>
    matchesKeybindingFilter(filter, `${label} ${devices} ${displayed ? "" : "Unassigned"}`, [desktopKeys, daylightKeys]),
  );

  return (
    <div className="settings-fields">
      <p className="settings-note keybinding-note">Select a shortcut to record a new one. Shared shortcuts sync to paired Daylight devices when you save.</p>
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
      {rows.length === 0 && <p className="settings-note keybinding-note" role="status">No keybindings match your search.</p>}
      <ul className="keybinding-list">
        {rows.map(({ id, label, displayed, devices, daylightKeys, shared }) => (
          <li key={id} className="keybinding-row">
            <div>
              <div>{label}</div>
              <div className="settings-note">
                {devices}
                {shared && ` ${daylightKeys || "Unassigned"}`}
              </div>
            </div>
            <button type="button" className="btn keybinding-record" disabled={busy}
              aria-label={`${label} shortcut, ${recording === id ? "recording" : displayed || "unassigned"}`}
              onClick={(event) => {
                event.currentTarget.focus();
                setRecording(id);
                setError(undefined);
              }}
              onBlur={() => { setRecording(null); setError(undefined); }}
              onKeyDown={(event) => record(event, id)}>
              {recording === id ? "Press keys…" : displayed || "Unassigned"}
            </button>
            <button type="button" className="btn" aria-label={`Clear ${label} shortcut`}
              disabled={busy || bindings[id] === null} onClick={() => onChange({ ...bindings, [id]: null })}>
              Clear
            </button>
            <button type="button" className="btn" aria-label={`Reset ${label} to default`}
              disabled={busy || bindings[id] === undefined} onClick={() => reset(id)}>
              Reset to Default
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
