import type { AgentUpdateNote } from "./AgentUpdateNote";

/** The update action and the result of the last attempt. */
export function AgentUpdateCell({ name, command, note, updating, updateBusy, onUpdate }: {
  name: string;
  command: string | undefined;
  note: AgentUpdateNote | undefined;
  updating: boolean;
  updateBusy: boolean;
  onUpdate: () => void;
}) {
  return (
    <td>
      {command && (
        <button type="button" className="btn health-update" disabled={updateBusy}
          aria-label={`${updating ? "Updating" : "Update"} ${name}`}
          data-tooltip={`Runs ${command}`} onClick={onUpdate}>
          {updating ? "Updating…" : "Update"}
        </button>
      )}
      {note && (
        <div className={note.ok ? "health-note" : "health-error"} role={note.ok ? "status" : "alert"}>
          {note.message}
        </div>
      )}
    </td>
  );
}
