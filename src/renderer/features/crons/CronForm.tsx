import { useState, type FormEvent } from "react";
import type { AgentKind } from "../../../shared/agentKind";
import { AGENT_LABELS } from "../../../shared/agentLabels";
import type { CronInput } from "../../../shared/cronInput";
import type { CronTarget } from "../../../shared/cronTarget";
import { errorMessage } from "../../../shared/errorMessage";
import { ModalSelect } from "../modals/ModalSelect";
import { getAppSettingsCache } from "../settings/appSettingsCache";
import type { CronDraft } from "./CronDraft";
import { cronFromDraft } from "./cronFromDraft";

export function CronForm({ cron, busy, onSave, onCancel }: {
  cron: CronInput | null;
  busy: boolean;
  onSave: (input: CronInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<CronDraft>(() => ({
    title: "", agent: getAppSettingsCache().lastAgent, cwd: getAppSettingsCache().lastCwd,
    cron: "0 9 * * 1-5", prompt: "", enabled: false, pin: false, ...cron, target: cron?.target ?? "new",
  }));
  const home = draft.target === "home";
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const blocked = busy || picking;
  const patch = (value: Partial<CronDraft>) => setDraft((current) => ({ ...current, ...value }));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!blocked) void onSave(cronFromDraft(draft));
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
        Title (optional)
        <input autoFocus value={draft.title ?? ""} disabled={blocked}
          onChange={(event) => patch({ title: event.target.value })} placeholder="Daily review YYYY-MM-DD HH:MM" />
      </label>
      <p className="crons-hint">Titles can include YYYY-MM-DD, HH:MM, or H:MM for the run’s local date and time.</p>
      <label>
        Send to
        <ModalSelect value={draft.target} disabled={blocked}
          onChange={(event) => patch({ target: event.target.value as CronTarget })}>
          <option value="new">New session</option>
          <option value="home">Home session</option>
        </ModalSelect>
      </label>
      <div className="cron-fields">
        {!home && <label>
          Agent
          <ModalSelect value={draft.agent} disabled={blocked}
            onChange={(event) => patch({ agent: event.target.value as AgentKind })}>
            {Object.entries(AGENT_LABELS).map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}
          </ModalSelect>
        </label>}
        <label>
          Schedule (local time)
          <input required value={draft.cron} disabled={blocked} spellCheck={false} aria-describedby="cron-schedule-help"
            onChange={(event) => patch({ cron: event.target.value })} placeholder="0 9 * * 1-5" />
        </label>
      </div>
      <p id="cron-schedule-help" className="crons-hint">Minute · hour · day of month · month · day of week (0 = Sun … 6 = Sat). Example: 0 9 * * 1-5 runs Mon–Fri at 9 AM.</p>
      {home ? (
        <p className="crons-hint">
          {getAppSettingsCache().homeCwd
            ? "Each run sends the prompt to Home, in Home’s folder and agent."
            : "Home is off, so runs will fail until you set a Home folder in Settings."}
        </p>
      ) : <label>
        Folder
        <div className="cron-folder">
          <input required value={draft.cwd} disabled={blocked} spellCheck={false} placeholder="/path/to/project"
            onChange={(event) => patch({ cwd: event.target.value })} />
          <button type="button" className="btn" disabled={blocked} onClick={() => void browse()}>Browse</button>
        </div>
      </label>}
      <label>
        Prompt
        <textarea required rows={4} value={draft.prompt} disabled={blocked}
          onChange={(event) => patch({ prompt: event.target.value })} />
      </label>
      <label className="modal-check">
        <input type="checkbox" checked={draft.enabled === true} disabled={blocked}
          onChange={(event) => patch({ enabled: event.target.checked })} />
        Enabled
      </label>
      {!home && <label className="modal-check">
        <input type="checkbox" checked={draft.pin === true} disabled={blocked}
          onChange={(event) => patch({ pin: event.target.checked })} />
        Pin new sessions
      </label>}
      {error && <p className="crons-error" role="alert">{error}</p>}
      <div className="cron-actions">
        <button type="button" className="btn" disabled={blocked} onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn primary"
          disabled={blocked || !draft.prompt.trim() || (!home && !draft.cwd.trim()) || !draft.cron.trim()}>
          {busy ? "Saving…" : "Save cron"}
        </button>
      </div>
    </form>
  );
}
