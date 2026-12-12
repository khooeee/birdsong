import { useEffect, useRef, useState, type FormEvent } from "react";
import { errorMessage } from "../../../shared/errorMessage";
import type { PullRequestSnooze } from "../../../shared/pullRequestSnooze";
import { enabledSnoozeTypes } from "../../../shared/enabledSnoozeTypes";
import type { Session } from "../../../shared/session";
import { snoozeGroupName } from "../../../shared/snoozeGroupName";
import { DateTimeField } from "../dateTimePicker/DateTimeField";
import { dateTimeInputValue } from "../dateTimePicker/dateTimeInputValue";
import { ModalSelect } from "../modals/ModalSelect";
import { getAppSettingsCache } from "../settings/appSettingsCache";
import { CurrentSnooze } from "./CurrentSnooze";
import { initialSnoozeDate } from "./initialSnoozeDate";
import { SnoozeAfterSessionField } from "./SnoozeAfterSessionField";
import { SnoozeGroupField } from "./SnoozeGroupField";
import { snoozeGroups } from "./snoozeGroups";
import { SnoozePresets } from "./SnoozePresets";
import { snoozeTargetSessions } from "./snoozeTargetSessions";
import { SnoozePullRequestFields } from "./SnoozePullRequestFields";
import { Modal } from "../modals/Modal";
import "./snoozeSessionDialog.css";

const LAST_GROUP_KEY = "lastSnoozeGroup";

/**
 * Snoozes a session, or shows its snooze, cancellable, and replaces it. It can wait for the running `sessions`.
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
  const choices = enabledSnoozeTypes(getAppSettingsCache().snoozeTypes);
  const [selection, setSelection] = useState<string | undefined>(prefill?.condition);
  const choice = choices.find((item) => item.key === selection) ?? choices[0];
  const kind = choice?.kind;
  const [group, setGroup] = useState(() => localStorage.getItem(LAST_GROUP_KEY) ?? "Review");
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

  const current = session.snooze;
  const urls = session.pullRequestUrls;
  const watchesPullRequest = kind === "pullRequest";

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
    if (saving || !choice) return;
    const fields = new FormData(event.currentTarget);
    const pastedUrl = fields.get("pastedPullRequestUrl");
    const pullRequestUrl = pastedUrl ?? fields.get("pullRequestUrl");
    const waitFor = fields.get("afterSessionId");
    setSaving(true);
    setError("");
    try {
      if (kind === "manual") {
        const name = snoozeGroupName(group);
        if (!name) throw new Error("Enter a snooze group name.");
        await window.birdsong.snoozeSession(session.id, { type: "manual", inputs: { group: name } });
        localStorage.setItem(LAST_GROUP_KEY, name);
      } else if (kind === "time") {
        const date = due === initial.input ? initial.date : new Date(due);
        if (!(date.getTime() > Date.now())) throw new Error("Choose a time in the future.");
        await window.birdsong.snoozeSession(session.id, { type: "time", inputs: { at: date.toISOString() }, prompt });
      } else if (kind === "session") {
        if (typeof waitFor !== "string") throw new Error("Choose a session to wait for.");
        await window.birdsong.snoozeSession(session.id, { type: "session", inputs: { afterSessionId: waitFor }, prompt });
      } else {
        if (typeof pullRequestUrl !== "string") throw new Error("Choose a pull request or enter its URL.");
        await window.birdsong.snoozeSession(session.id, {
          type: choice.type, inputs: { url: pullRequestUrl }, prompt, rememberPullRequest: pastedUrl !== null,
        });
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
        <h2 id="snooze-title">Snooze</h2>
        {current && (
          <>
            <CurrentSnooze sessionId={session.id} snooze={current} disabled={saving} onError={setError} />
            {choice && <h3>Replace it</h3>}
          </>
        )}
        {!choice ? (
          <p>Enable a type in Settings → Scheduling → Snoozes to set a new snooze.</p>
        ) : (
          <>
            <label>
              Snooze until
              <ModalSelect autoFocus value={choice.key} disabled={saving} onChange={(event) => {
                setSelection(event.target.value);
                setError("");
              }}>
                {choices.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
              </ModalSelect>
            </label>
            {kind === "manual" ? (
              <SnoozeGroupField group={group} groups={snoozeGroups(sessions)} disabled={saving} onChange={(name) => {
                setGroup(name);
                setError("");
              }} />
            ) : kind === "time" ? (
              <DateTimeField label={session.home ? "Wake at" : "Pin at"}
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
            {kind !== "manual" && (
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
            )}
          </>
        )}
        {error && <p className="snooze-error" role="alert">{error}</p>}
        <div className="snooze-actions">
          <button type="button" className="btn" disabled={saving} onClick={() => dialog.current?.close()}>{choice ? "Cancel" : "Close"}</button>
          {choice && <button type="submit" className="btn primary" disabled={saving}>
            {saving ? "Saving…" : current ? "Replace Snooze" : "Snooze"}
          </button>}
        </div>
      </form>
    </Modal>
  );
}
