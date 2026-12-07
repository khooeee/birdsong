import { useEffect, useRef, useState, type FormEvent } from "react";
import { errorMessage } from "../../../shared/errorMessage";
import type { PullRequestSnooze } from "../../../shared/pullRequestSnooze";
import type { Session } from "../../../shared/session";
import { ModalSelect } from "../modals/ModalSelect";
import { getAppSettingsCache } from "../settings/appSettingsCache";
import { initialSnoozeDate } from "./initialSnoozeDate";
import { SnoozeList } from "./SnoozeList";
import { SnoozePullRequestFields } from "./SnoozePullRequestFields";
import { Modal } from "../modals/Modal";
import "./snoozeSessionDialog.css";

type Trigger = "time" | PullRequestSnooze["condition"];

/** Lists a session's pending snoozes, each cancellable, and adds another. */
export function SnoozeSessionDialog({ session, onDismiss }: {
  session: Session;
  onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState<Trigger>("time");
  const [initial] = useState(() => {
    const date = initialSnoozeDate(getAppSettingsCache());
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return { date, input: local.toISOString().slice(0, 16) };
  });
  const [due, setDue] = useState(initial.input);
  const [selectedPr, setSelectedPr] = useState<string>();
  const [url, setUrl] = useState("");
  const [prompt, setPrompt] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const pending = session.snoozes ?? [];
  const urls = session.pullRequestUrls;

  // Keep the default the user saw, even as new links arrive during a streamed turn.
  if (kind !== "time") {
    if (selectedPr === undefined && urls?.[0]) setSelectedPr(urls[0]);
    else if (selectedPr && !urls?.includes(selectedPr)) setSelectedPr("");
  }

  useEffect(() => {
    if (kind !== "time") void window.birdsong.sessionPullRequestUrls(session.id).catch(() => undefined);
  }, [kind, session.id]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    const pastedUrl = fields.get("pastedPullRequestUrl");
    const pullRequestUrl = pastedUrl ?? fields.get("pullRequestUrl");
    setSaving(true);
    setError("");
    try {
      if (kind === "time") {
        const date = due === initial.input ? initial.date : new Date(due);
        if (!(date.getTime() > Date.now())) throw new Error("Choose a time in the future.");
        await window.birdsong.snoozeSession(session.id, date.toISOString(), prompt);
      } else {
        if (typeof pullRequestUrl !== "string") throw new Error("Choose a pull request or enter its URL.");
        await window.birdsong.snoozeSessionForPullRequest(session.id, pullRequestUrl, kind, prompt, pastedUrl !== null);
      }
      dialog.current?.close();
    } catch (error) {
      setError(errorMessage(error));
      setSaving(false);
    }
  };

  return (
    <Modal ref={dialog} className="snooze-dialog" aria-labelledby="snooze-title" onClose={onDismiss}
      dismissDisabled={saving}>
      <form className="modal" onSubmit={(event) => void submit(event)}>
        <h2 id="snooze-title">Snoozes</h2>
        {pending.length > 0 && (
          <>
            <SnoozeList sessionId={session.id} snoozes={pending} disabled={saving} onError={setError} />
            <h3>Add another snooze</h3>
          </>
        )}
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
          <SnoozePullRequestFields urls={urls}
            selectedPr={selectedPr} onSelectPr={setSelectedPr}
            url={url} onChangeUrl={setUrl} disabled={saving} />
        )}
        <label>
          Prompt
          <textarea rows={3} placeholder="Optional" value={prompt} disabled={saving}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
              event.preventDefault();
              if (!event.repeat) event.currentTarget.form?.requestSubmit();
            }} />
        </label>
        {error && <p className="snooze-error" role="alert">{error}</p>}
        <div className="snooze-actions">
          <button type="button" className="btn" disabled={saving} onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="submit" className="btn primary" disabled={saving}>{saving ? "Saving…" : pending.length ? "Add Snooze" : "Snooze"}</button>
        </div>
      </form>
    </Modal>
  );
}
