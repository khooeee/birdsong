import { useEffect, useRef, useState } from "react";
import { AGENT_LABELS } from "../../../shared/agentLabels";
import type { CronInput } from "../../../shared/cronInput";
import { cronLabel } from "../../../shared/cronLabel";
import type { CronsSnapshot } from "../../../shared/cronsSnapshot";
import { errorMessage } from "../../../shared/errorMessage";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import { CronForm } from "./CronForm";
import "./crons.css";

export function CronsSettings({ active, busy, setBusy }: {
  active: boolean;
  busy: boolean;
  setBusy: (busy: boolean) => void;
}) {
  const [snapshot, setSnapshot] = useState<CronsSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  // -1 creates a cron; null shows the list.
  const [editing, setEditing] = useState<number | null>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const blocked = busy || !snapshot || snapshot.errors.length > 0;

  useEffect(() => {
    if (!active || snapshot) return;
    setError(null);
    let stopped = false;
    window.birdsong.getCrons().then((result) => {
      if (!stopped) setSnapshot(result);
    }).catch((err) => {
      if (!stopped) setError(errorMessage(err));
    });
    return () => { stopped = true; };
  }, [active, snapshot]);

  const cancelEdit = () => {
    setEditing(null);
    setError(null);
    requestAnimationFrame(() => addRef.current?.focus());
  };

  const save = async (crons: CronInput[]) => {
    if (blocked || !snapshot) return;
    setBusy(true);
    setError(null);
    try {
      setSnapshot(await window.birdsong.saveCrons(crons, snapshot.revision));
      cancelEdit();
    } catch (err) {
      setError(ipcErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const saveEntry = (entry: CronInput) => {
    const crons = snapshot?.crons ?? [];
    return save(editing === -1 ? [...crons, entry] : crons.map((cron, i) => i === editing ? entry : cron));
  };

  return (
    <div className="settings-fields" onKeyDown={(event) => {
      if (event.key === "Escape" && editing !== null && !busy && !event.nativeEvent.isComposing) {
        event.preventDefault();
        cancelEdit();
      }
    }}>
      <p className="crons-hint">Each enabled cron starts a new session or sends its prompt to Home. Birdsong skips runs scheduled while the app is closed, and notifies you when a run fails.</p>
      {snapshot?.errors.length ? <div className="crons-error" role="alert">{snapshot.errors.join("; ")}</div> : null}
      {error && <div className="crons-error" role="alert">{error}</div>}
      {!snapshot && !error && <p>Loading crons…</p>}
      {editing !== null ? (
        <CronForm key={editing} cron={snapshot?.crons[editing] ?? null} busy={blocked}
          onSave={saveEntry} onCancel={cancelEdit} />
      ) : (
        <>
          {snapshot && !snapshot.errors.length && !snapshot.crons.length && <p className="crons-hint">No crons yet.</p>}
          <ul className="crons-list">
            {snapshot?.crons.map((cron, index) => (
              <li key={index} className="cron-row">
                <div className="cron-details">
                  <h3>{cronLabel(cron)}</h3>
                  <p className="cron-summary"><code>{cron.cron}</code> · {cron.target === "home" ? "→ Home" : cron.agent && AGENT_LABELS[cron.agent]} · {cron.enabled === true ? "Enabled" : "Disabled"}{cron.target !== "home" && cron.pin === true ? " · Pinned" : ""}</p>
                  {cron.target !== "home" && <p className="cron-path">{cron.cwd}</p>}
                  <p className="cron-prompt">{cron.prompt}</p>
                </div>
                <div className="cron-actions">
                  <button type="button" className="btn" disabled={blocked} onClick={() => {
                    setError(null);
                    setEditing(index);
                  }}>Edit</button>
                  <button type="button" className="btn" disabled={blocked} onClick={() => void save(
                    snapshot.crons.map((entry, i) => i === index ? { ...entry, enabled: entry.enabled !== true } : entry),
                  )}>{cron.enabled === true ? "Disable" : "Enable"}</button>
                  <button type="button" className="btn" disabled={blocked}
                    aria-label={`Delete cron: ${cronLabel(cron)}`}
                    onClick={() => void save(snapshot.crons.filter((_, i) => i !== index))}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
          <button ref={addRef} type="button" className="btn primary" disabled={blocked} onClick={() => {
            setError(null);
            setEditing(-1);
          }}>Add cron</button>
        </>
      )}
    </div>
  );
}
