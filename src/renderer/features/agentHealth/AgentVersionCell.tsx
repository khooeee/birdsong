import type { AgentHealth } from "../../../shared/agentHealth";
import type { AgentUpdateNote } from "./AgentUpdateNote";

/** The Version column: version, install source, bundled adapter, and the Update button with its outcome. */
export function AgentVersionCell({ health, note, updating, updateBusy, onUpdate }: {
  health: AgentHealth | undefined;
  note: AgentUpdateNote | undefined;
  updating: boolean;
  updateBusy: boolean;
  onUpdate: () => void;
}) {
  return (
    <td>
      {!health ? (!note && <div className="health-dim">Checking…</div>) : !health.path ? (
        <div className="health-dim">Not installed</div>
      ) : (
        <>
          <div title={health.path}>{health.version ?? "Unknown version"}</div>
          <div className="health-dim">{health.source}</div>
          {health.adapterVersion && <div className="health-dim">ACP adapter {health.adapterVersion}</div>}
          {health.updateCommand && (
            <button type="button" className="btn health-update" disabled={updateBusy}
              data-tooltip={`Runs ${health.updateCommand}`} onClick={onUpdate}>
              {updating ? "Updating…" : "Update"}
            </button>
          )}
        </>
      )}
      {note && (
        <div className={note.ok ? "health-note" : "health-error"} role={note.ok ? "status" : "alert"}>
          {note.message}
        </div>
      )}
    </td>
  );
}
