import { useEffect, useRef, useState, type FormEvent } from "react";
import { errorMessage } from "../../../shared/errorMessage";
import type { PullRequestSnooze } from "../../../shared/pullRequestSnooze";
import type { Session } from "../../../shared/session";
import { DateTimeField } from "../dateTimePicker/DateTimeField";
import { dateTimeInputValue } from "../dateTimePicker/dateTimeInputValue";
import { ModalSelect } from "../modals/ModalSelect";
import { getAppSettingsCache } from "../settings/appSettingsCache";
import { initialSnoozeDate } from "./initialSnoozeDate";
import { SnoozeAfterSessionField } from "./SnoozeAfterSessionField";
import { SnoozeList } from "./SnoozeList";
import { SnoozePresets } from "./SnoozePresets";
import { snoozeTargetSessions } from "./snoozeTargetSessions";
import { SnoozePullRequestFields } from "./SnoozePullRequestFields";
import { Modal } from "../modals/Modal";
import "./snoozeSessionDialog.css";

type Trigger = "time" | PullRequestSnooze["condition"] | "session";

/**
 * Lists a session's pending snoozes, each cancellable, and adds another. It can wait for the running `sessions`.
 * `prefill` starts it on a pull request and condition.
 */
export function SnoozeSessionDialog({ session, sessions, prefill, onDismiss }: {
  session: Session;
  sessions: Session[];
  prefill?: PullRequestSnooze;
  onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const promptField = useRef<HTMLTextAreaElement>(null);
  const [kind, setKind] = useState<Trigger>(prefill?.condition ?? "time");
  const [initial] = useState(() => {
    const date = initialSnoozeDate(getAppSettingsCache());
    return { date, input: dateTimeInputValue(date) };
  });
  const [due, setDue] = useState(initial.input);
  const [pickerOpen, setPickerOpen] = useState(false);
  // A prefilled PR that isn't saved on the session goes in the URL field, as if pasted.
  const prefillSaved = !!prefill && !!session.pullRequestUrls?.includes(prefill.url);
  const [selectedPr, setSelectedPr] = useState(prefillSaved ? prefill.url : prefill && "");
  const [afterSessionId, setAfterSessionId] = useState<string>();
  const [url, setUrl] = useState(prefill && !prefillSaved ? prefill.url : "");
  const [prompt, setPrompt] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const pending = session.snoozes ?? [];
  const urls = session.pullRequestUrls;
  const watchesPullRequest = kind !== "time" && kind !== "session";

  // Keep the default the user saw, even as new links arrive during a streamed turn.
  if (watchesPullRequest) {
    if (selectedPr === undefined && urls?.[0]) setSelectedPr(urls[0]);
    else if (selectedPr && !urls?.includes(selectedPr)) setSelectedPr("");
  }
  // Likewise keep the session picked by default as others start and stop; pick again if it stops.
  const targets = snoozeTargetSessions(sessions, session.id);
  if (kind === "session" && !targets.some((target) => target.id === afterSessionId) && targets[0]) {
    setAfterSessionId(targets[0].id);
  }

  useEffect(() => {
    if (watchesPullRequest) void window.birdsong.sessionPullRequestUrls(session.id).catch(() => undefined);
  }, [watchesPullRequest, session.id]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    const pastedUrl = fields.get("pastedPullRequestUrl");
    const pullRequestUrl = pastedUrl ?? fields.get("pullRequestUrl");
    const waitFor = fields.get("afterSessionId");
    setSaving(true);
    setError("");
    try {
      if (kind === "time") {
        const date = due === initial.input ? initial.date : new Date(due);
        if (!(date.getTime() > Date.now())) throw new Error("Choose a time in the future.");
        await window.birdsong.snoozeSession(session.id, date.toISOString(), prompt);
      } else if (kind === "session") {
        if (typeof waitFor !== "string") throw new Error("Choose a session to wait for.");
        await window.birdsong.snoozeSessionAfterSession(session.id, waitFor, prompt);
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
      dismissDisabled={saving || pickerOpen} initialFocusRef={prefill && promptField}>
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
            <option value="session">another session finishes</option>
            <option value="checks">GitHub PR checks finish</option>
            <option value="approval">GitHub PR is approved</option>
            <option value="merge">GitHub PR is merged/closed</option>
            <option value="commitStatus">GitHub commit status changes</option>
          </ModalSelect>
        </label>
        {kind === "time" ? (
          <DateTimeField label={session.home ? "Wake at (local time)" : "Pin at (local time)"}
            actions={<SnoozePresets value={due} onChange={setDue} disabled={saving} />}
            value={due} onChange={setDue} disabled={saving} pickerOpen={pickerOpen} onPickerOpenChange={setPickerOpen} />
        ) : kind === "session" ? (
          <SnoozeAfterSessionField targets={targets} value={afterSessionId} onChange={setAfterSessionId}
            disabled={saving} />
        ) : (
          <SnoozePullRequestFields urls={urls}
            selectedPr={selectedPr} onSelectPr={setSelectedPr}
            url={url} onChangeUrl={setUrl} disabled={saving} />
        )}
        <label>
          Prompt
          <textarea ref={promptField} rows={3} placeholder="Optional" value={prompt} disabled={saving}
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
