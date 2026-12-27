import { useState, type KeyboardEvent } from "react";
import type { ConnectedComputer } from "../../../shared/desktopLink/connectedComputer";

/** One saved connection: open its window, rename it or delete it. */
export function ConnectionRow({ computer, onOpen, onRename, onDelete }: {
  computer: ConnectedComputer;
  onOpen: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
}) {
  const { id, name, address } = computer;
  /** Null while not renaming. */
  const [draft, setDraft] = useState<string | null>(null);

  const finish = () => {
    if (draft?.trim() && draft.trim() !== name) onRename(id, draft);
    setDraft(null);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") finish();
    if (event.key !== "Escape") return;
    // Leave the dialog open.
    event.preventDefault();
    event.stopPropagation();
    setDraft(null);
  };

  return (
    <li className="connection-row">
      {draft === null ? (
        <button type="button" className="btn connection-open" aria-label={`Open ${name}`} onClick={() => onOpen(id)}>
          <span className="connection-name">{name}</span>
          <span className="connection-address">{address}</span>
        </button>
      ) : (
        <input autoFocus value={draft} aria-label={`New name for ${name}`} spellCheck={false} onKeyDown={onKeyDown}
          onChange={(event) => setDraft(event.target.value)} />
      )}
      {draft === null
        ? <button type="button" className="btn" aria-label={`Rename ${name}`} onClick={() => setDraft(name)}>Rename</button>
        : <button type="button" className="btn" onClick={finish}>Save</button>}
      <button type="button" className="btn" aria-label={`Delete ${name}`} onClick={() => onDelete(id)}>Delete</button>
    </li>
  );
}
