import { AGENT_LABELS } from "../../../shared/agentLabels";
import type { CronInput } from "../../../shared/cronInput";
import { cronLabel } from "../../../shared/cronLabel";
import { CronForm } from "./CronForm";
import { formatNextRun } from "./formatNextRun";
import { sampleCron } from "./sampleCron";
import { sortCronsByNextRun } from "./sortCronsByNextRun";
import { useCurrentMinute } from "./useCurrentMinute";
import type { useCronsEditor } from "./useCronsEditor";
import "../settings/settingsCards.css";
import "./crons.css";

/** Settings → Crons: list by next run, add, edit, enable, disable and delete crons. The Settings footer shows its errors. */
export function CronsSettingsFields({ editor, busy, workflowNames }: {
  editor: ReturnType<typeof useCronsEditor>;
  busy: boolean;
  workflowNames: string[];
}) {
  const { snapshot, error, editing, edit, cancelEdit, save, addRef } = editor;
  const blocked = busy || editor.blocked;
  const crons = snapshot?.crons ?? [];
  const now = useCurrentMinute();
  const saveEntry = (entry: CronInput) =>
    save(editing === -1 ? [...crons, entry] : crons.map((cron, i) => (i === editing ? entry : cron)));

  return (
    <>
      <p className="crons-hint">Schedule a prompt or workflow in a new session, or send a prompt to Home. Birdsong skips runs while the app is closed and notifies you when a run fails. Changes save right away.</p>
      {snapshot?.errors.length ? <div className="crons-error" role="alert">{snapshot.errors.join("; ")}</div> : null}
      {!snapshot && !error && <p>Loading crons…</p>}
      {editing !== null ? (
        <CronForm key={editing} cron={crons[editing] ?? null} workflowNames={workflowNames}
          busy={blocked} onSave={saveEntry} onCancel={cancelEdit} />
      ) : (
        <>
          {snapshot && !snapshot.errors.length && !crons.length && <p className="crons-hint">No crons yet.</p>}
          <ul className="settings-cards">
            {sortCronsByNextRun(crons, now).map(({ cron, index, nextRun }) => (
              <li key={index} className="settings-card cron-row">
                <div className="cron-details">
                  <h3>{cronLabel(cron)}</h3>
                  <p className="cron-summary">
                    <code>{cron.cron}</code> · {cron.target === "home" ? "→ Home" : cron.agent && AGENT_LABELS[cron.agent]}
                    {cron.workflow && (cron.title?.trim() ? ` · Workflow “${cron.workflow}”` : " · Workflow")}
                    {cron.enabled === true ? " · Enabled" : " · Disabled"}
                    {cron.target !== "home" && cron.pin === true && " · Pinned"}
                  </p>
                  {cron.enabled === true && (
                    <p className="cron-next-run">{nextRun ? `Next run: ${formatNextRun(nextRun, now)}` : "No upcoming run"}</p>
                  )}
                  {cron.target !== "home" && <p className="cron-path">{cron.cwd}</p>}
                  {cron.prompt && <p className="cron-prompt">{cron.prompt}</p>}
                </div>
                <div className="cron-actions">
                  <button type="button" className="btn" disabled={blocked} onClick={() => edit(index)}>Edit</button>
                  <button type="button" className="btn" disabled={blocked} onClick={() => void save(
                    crons.map((entry, i) => i === index ? { ...entry, enabled: entry.enabled !== true } : entry),
                  )}>{cron.enabled === true ? "Disable" : "Enable"}</button>
                  <button type="button" className="btn" disabled={blocked}
                    aria-label={`Delete cron: ${cronLabel(cron)}`}
                    onClick={() => void save(crons.filter((_, i) => i !== index))}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
          <div className="crons-add">
            <button ref={addRef} type="button" className="btn primary" disabled={blocked} onClick={() => edit(-1)}>Add cron</button>
            {!crons.length && (
              <button type="button" className="btn" disabled={blocked}
                onClick={() => void save([sampleCron])}>Add sample cron</button>
            )}
          </div>
        </>
      )}
    </>
  );
}
