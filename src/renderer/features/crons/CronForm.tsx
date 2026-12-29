import { useEffect, useState, type FormEvent } from "react";
import type { AgentKind } from "../../../shared/agentKind";
import { AGENT_LABELS } from "../../../shared/agentLabels";
import type { CronInput } from "../../../shared/cronInput";
import type { CronTarget } from "../../../shared/cronTarget";
import { errorMessage } from "../../../shared/errorMessage";
import { remoteComputer } from "../computers/remoteComputer";
import { ModalSelect } from "../modals/ModalSelect";
import { SavedSessionConfig } from "../sessions/SavedSessionConfig";
import { getAppSettingsCache } from "../settings/appSettingsCache";
import { WorkflowSelect } from "../workflows/WorkflowSelect";
import type { CronDraft } from "./CronDraft";
import { cronFromDraft } from "./cronFromDraft";

export function CronForm({ cron, workflowNames, busy, onDirtyChange, onSave, onCancel }: {
  cron: CronInput | null;
  workflowNames: string[];
  busy: boolean;
  onDirtyChange: (dirty: boolean) => void;
  onSave: (input: CronInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [initial] = useState<CronDraft>(() => ({
    title: "", agent: getAppSettingsCache().lastAgent, cwd: getAppSettingsCache().lastCwd,
    cron: "0 9 * * 1-5", enabled: false, pin: false, ...cron, target: cron?.target ?? "new", prompt: cron?.prompt ?? "",
  }));
  const [draft, setDraft] = useState(initial);
  const dirty = JSON.stringify(cronFromDraft(draft)) !== JSON.stringify(cronFromDraft(initial));
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  const home = draft.target === "home";
  const runsWorkflow = !home && !!draft.workflow;
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const blocked = busy || picking;
  const canSave = !blocked && !!draft.cron.trim() && (home || !!draft.cwd.trim()) && (runsWorkflow || !!draft.prompt.trim());
  const patch = (value: Partial<CronDraft>) => setDraft((current) => ({ ...current, ...value }));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (canSave) void onSave(cronFromDraft(draft));
  };
  const browse = async () => {
    setPicking(true);
    setError(null);
    try {
      const cwd = await window.birdsong.pickFolder(draft.cwd);
      if (cwd) patch({ cwd });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPicking(false);
    }
  };

  return (
    <form className="cron-form" onSubmit={submit}>
      <h3>{cron ? "Edit cron" : "New cron"}</h3>
      <label>
        Send to
        <ModalSelect value={draft.target} disabled={blocked}
          onChange={(event) => patch({ target: event.target.value as CronTarget })}>
          <option value="new">New session</option>
          <option value="home">Home session</option>
        </ModalSelect>
      </label>
      {!home && <WorkflowSelect names={workflowNames} value={draft.workflow ?? ""} disabled={blocked}
        onChange={(name) => patch({ workflow: name || undefined })} />}
      <label>
        {runsWorkflow ? "Workflow input (optional)" : "Prompt"}
        <textarea autoFocus required={!runsWorkflow} rows={4} value={draft.prompt} disabled={blocked}
          placeholder={runsWorkflow ? "Available to workflow steps as {{input}}" : undefined}
          onChange={(event) => patch({ prompt: event.target.value })} />
      </label>
      {runsWorkflow && <p className="crons-hint">Each run starts a new session even if an earlier run is still active.</p>}
      <label>
        Schedule (local time)
        <input required value={draft.cron} disabled={blocked} spellCheck={false} aria-describedby="cron-schedule-help"
          onChange={(event) => patch({ cron: event.target.value })} placeholder="0 9 * * 1-5" />
      </label>
      <p id="cron-schedule-help" className="crons-hint">Minute · hour · day of month · month · day of week (0 = Sun … 6 = Sat). Example: 0 9 * * 1-5 runs Mon–Fri at 9 AM.</p>
      {home ? (
        <p className="crons-hint">
          {getAppSettingsCache().homeCwd
            ? "Each run sends the prompt to Home, in Home’s folder and agent."
            : "Home is off, so runs will fail until you set a Home folder in Settings."}
        </p>
      ) : <>
        <label>
          Title (optional)
          <input value={draft.title ?? ""} disabled={blocked}
            onChange={(event) => patch({ title: event.target.value })} placeholder="Daily review YYYY-MM-DD HH:MM" />
        </label>
        <p className="crons-hint">Titles can include YYYY-MM-DD, HH:MM, or H:MM for the run’s local date and time.</p>
        <label>
          Agent
          <ModalSelect value={draft.agent} disabled={blocked}
            onChange={(event) => patch({
              agent: event.target.value as AgentKind, modelValue: undefined, effortValue: undefined,
            })}>
            {Object.entries(AGENT_LABELS).map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}
          </ModalSelect>
        </label>
        <SavedSessionConfig key={draft.agent} agent={draft.agent} modelValue={draft.modelValue}
          effortValue={draft.effortValue} disabled={blocked}
          onChange={(modelValue, effortValue) => patch({ modelValue, effortValue })} />
        <label>
          Folder
          <div className="cron-folder">
            <input required value={draft.cwd} disabled={blocked} spellCheck={false} placeholder="/path/to/project"
              onChange={(event) => patch({ cwd: event.target.value })} />
            {remoteComputer === null &&
              <button type="button" className="btn" disabled={blocked} onClick={() => void browse()}>Browse</button>}
          </div>
        </label>
      </>}
      <label className="modal-check">
        <input type="checkbox" checked={draft.enabled === true} disabled={blocked}
          onChange={(event) => patch({ enabled: event.target.checked })} />
        Enabled
      </label>
      {!home && <label className="modal-check">
        <input type="checkbox" checked={draft.pin === true} disabled={blocked}
          onChange={(event) => patch({ pin: event.target.checked })} />
        Pin
      </label>}
      {error && <p className="crons-error" role="alert">{error}</p>}
      <div className="cron-actions">
        <button type="button" className="btn" disabled={blocked} onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn primary" disabled={!canSave}>
          {busy ? "Saving…" : "Save cron"}
        </button>
      </div>
    </form>
  );
}
