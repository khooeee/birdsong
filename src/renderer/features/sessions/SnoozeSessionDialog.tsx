import { useEffect, useRef, useState, type FormEvent } from "react";
import { errorMessage } from "../../../shared/errorMessage";
import type { PullRequestSnooze } from "../../../shared/pullRequestSnooze";
import type { Session } from "../../../shared/session";
import type { SnoozePrompts } from "../../../shared/snoozePrompts";
import { ModalSelect } from "../modals/ModalSelect";
import { getAppSettingsCache } from "../settings/appSettingsCache";
import { initialSnoozeDate } from "./initialSnoozeDate";
import { SnoozePromptFields } from "./SnoozePromptFields";
import { SnoozePullRequestFields } from "./SnoozePullRequestFields";
import "../modals/modal.css";
import "./snoozeSessionDialog.css";

type Trigger = "time" | PullRequestSnooze["condition"];

export function SnoozeSessionDialog({ session, onDismiss }: {
  session: Session;
  onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState<Trigger>(session.snoozedPullRequest?.condition ?? "time");
  const [initial] = useState(() => {
    const date = initialSnoozeDate(session.snoozedUntil, getAppSettingsCache());
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return { date, input: local.toISOString().slice(0, 16) };
  });
  const [due, setDue] = useState(initial.input);
  const [selectedPr, setSelectedPr] = useState(session.snoozedPullRequest?.url);
  const [url, setUrl] = useState("");
  const [prompts, setPrompts] = useState<SnoozePrompts>(session.snoozePrompts ?? {});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { dialog.current?.showModal(); }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const pullRequestUrl = new FormData(event.currentTarget).get("pullRequestUrl");
    setSaving(true);
    setError("");
    try {
      if (kind === "time") {
        const date = due === initial.input ? initial.date : new Date(due);
        if (!(date.getTime() > Date.now())) throw new Error("Choose a time in the future.");
        await window.birdsong.snoozeSession(session.id, date.toISOString(), { prompt: prompts.prompt });
      } else {
        if (typeof pullRequestUrl !== "string") throw new Error("Choose a pull request or enter its URL.");
        const { prompt, ifPassed, ifFailed } = prompts;
        await window.birdsong.snoozeSessionForPullRequest(
          session.id, pullRequestUrl, kind, kind === "checks" ? { ifPassed, ifFailed } : { prompt },
        );
      }
      dialog.current?.close();
    } catch (error) {
      setError(errorMessage(error));
      setSaving(false);
    }
  };

  return (
    <dialog ref={dialog} className="snooze-dialog" aria-labelledby="snooze-title" onClose={onDismiss}
      onCancel={(event) => { if (saving) event.preventDefault(); }}>
      <form className="modal" onSubmit={(event) => void submit(event)}>
        <h2 id="snooze-title">Snooze session</h2>
        <label>
          Snooze until
          <ModalSelect autoFocus value={kind} disabled={saving} onChange={(event) => {
            setKind(event.target.value as Trigger);
            setError("");
          }}>
            <option value="time">a specific time</option>
            <option value="checks">GitHub PR checks finish</option>
            <option value="approval">GitHub PR is approved</option>
          </ModalSelect>
        </label>
        {kind === "time" ? (
          <label>
            {session.home ? "Wake at (local time)" : "Pin at (local time)"}
            <input type="datetime-local" required value={due} disabled={saving}
              onChange={(event) => setDue(event.target.value)} />
          </label>
        ) : (
          <SnoozePullRequestFields sessionId={session.id} previousUrl={session.snoozedPullRequest?.url}
            selectedPr={selectedPr} onSelectPr={setSelectedPr}
            url={url} onChangeUrl={setUrl} disabled={saving} />
        )}
        <SnoozePromptFields checks={kind === "checks"} prompts={prompts} onChange={setPrompts} disabled={saving} />
        {error && <p className="snooze-error" role="alert">{error}</p>}
        <div className="snooze-actions">
          <button type="button" className="btn" disabled={saving} onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="submit" className="btn primary" disabled={saving}>{saving ? "Saving…" : "Snooze"}</button>
        </div>
      </form>
    </dialog>
  );
}
