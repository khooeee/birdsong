import type { CronInput } from "../../../shared/cronInput";
import { CronCard } from "./CronCard";
import { CronForm } from "./CronForm";
import { sampleCron } from "./sampleCron";
import { sortCronsByNextRun } from "./sortCronsByNextRun";
import { useCronRuns } from "./useCronRuns";
import { useCurrentMinute } from "./useCurrentMinute";
import type { useCronsEditor } from "./useCronsEditor";
import "../settings/settingsCards.css";
import "./crons.css";

/** Settings → Crons: list by next run, run now, add, edit, enable, disable and delete crons. The Settings footer shows its errors. */
export function CronsSettingsFields({ editor, busy, workflowNames, onOpenSession }: {
  editor: ReturnType<typeof useCronsEditor>;
  busy: boolean;
  workflowNames: string[];
  onOpenSession: (sessionId: string) => void;
}) {
  const { snapshot, error, editing, edit, cancelEdit, save, addRef } = editor;
  const blocked = busy || editor.blocked;
  const crons = snapshot?.crons ?? [];
  const now = useCurrentMinute();
  const runs = useCronRuns();
  const saveEntry = (entry: CronInput) =>
    save(editing === -1 ? [...crons, entry] : crons.map((cron, i) => (i === editing ? entry : cron)));

  return (
    <>
      <p className="crons-hint">Schedule a prompt or workflow in a new session, or send a prompt to Home. Birdsong skips runs while the app is closed and notifies you when a run fails. Changes save right away.</p>
      {snapshot?.errors.length ? <div className="crons-error" role="alert">{snapshot.errors.join("; ")}</div> : null}
      {!snapshot && !error && <p>Loading crons…</p>}
      {editing !== null ? (
        <CronForm key={editing} cron={crons[editing] ?? null} workflowNames={workflowNames}
          busy={blocked} onDirtyChange={editor.setDirty} onSave={saveEntry} onCancel={cancelEdit} />
      ) : (
        <>
          {snapshot && !snapshot.errors.length && !crons.length && <p className="crons-hint">No crons yet.</p>}
          <ul className="settings-cards">
            {sortCronsByNextRun(crons, now).map(({ cron, index, nextRun }) => (
              <CronCard key={index} cron={cron} nextRun={nextRun} now={now} run={runs.runOf(cron)} blocked={blocked}
                onRun={() => void runs.start(cron)} onOpenSession={onOpenSession} onEdit={() => edit(index)}
                onToggle={() => void save(
                  crons.map((entry, i) => i === index ? { ...entry, enabled: entry.enabled !== true } : entry),
                )}
                onDelete={() => void save(crons.filter((_, i) => i !== index))} />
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
