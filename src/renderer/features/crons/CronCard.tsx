import { AGENT_LABELS } from "../../../shared/agentLabels";
import type { CronInput } from "../../../shared/cronInput";
import { cronLabel } from "../../../shared/cronLabel";
import type { CronRun } from "./CronRun";
import { formatNextRun } from "./formatNextRun";

/** One cron in Settings → Crons, with its next run, its actions and how its latest Run now went. */
export function CronCard({ cron, nextRun, now, run, blocked, onRun, onOpenSession, onEdit, onToggle, onDelete }: {
  cron: CronInput;
  nextRun: Date | null;
  now: Date;
  run: CronRun | undefined;
  blocked: boolean;
  onRun: () => void;
  onOpenSession: (sessionId: string) => void;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const sessionId = run?.sessionId;
  const legacyHome = (cron.target as string | undefined) === "home";
  return (
    <li className="settings-card cron-row">
      <div className="cron-details">
        <h3>{cronLabel(cron)}</h3>
        <p className="cron-summary">
          <code>{cron.cron}</code>
          {legacyHome ? " · Legacy Home cron" : (
            <>
              {cron.agent && ` · ${AGENT_LABELS[cron.agent]}`}
              {cron.modelValue && ` · Model ${cron.modelValue}`}
              {cron.effortValue && ` · Effort ${cron.effortValue}`}
              {cron.speedValue && ` · Speed ${cron.speedValue}`}
              {cron.workflow && (cron.title?.trim() ? ` · Workflow “${cron.workflow}”` : " · Workflow")}
              {cron.enabled === true ? " · Enabled" : " · Disabled"}
              {cron.pin === true && " · Pinned"}
            </>
          )}
        </p>
        {legacyHome && (
          <p className="crons-error" role="alert">Home was removed. Edit this cron to choose an agent and folder.</p>
        )}
        {!legacyHome && cron.enabled === true && (
          <p className="cron-next-run">{nextRun ? `Next run: ${formatNextRun(nextRun, now)}` : "No upcoming run"}</p>
        )}
        {!legacyHome && cron.cwd && <p className="cron-path">{cron.cwd}</p>}
        {cron.prompt && <p className="cron-prompt">{cron.prompt}</p>}
        {run?.error && <p className="crons-error" role="alert">Couldn’t run: {run.error}</p>}
      </div>
      <div className="cron-actions">
        {sessionId && (
          <div className="cron-run">
            {!run.error && <span role="status">Started</span>}
            <button type="button" className="btn" disabled={blocked} onClick={() => onOpenSession(sessionId)}>Open session</button>
          </div>
        )}
        <button type="button" className="btn" disabled={blocked || legacyHome || run?.starting} onClick={onRun}>
          {run?.starting ? "Starting…" : "Run now"}
        </button>
        <button type="button" className="btn" disabled={blocked} onClick={onEdit}>Edit</button>
        <button type="button" className="btn" disabled={blocked} onClick={onToggle}>
          {cron.enabled === true ? "Disable" : "Enable"}
        </button>
        <button type="button" className="btn" disabled={blocked}
          aria-label={`Delete cron: ${cronLabel(cron)}`} onClick={onDelete}>Delete</button>
      </div>
    </li>
  );
}
