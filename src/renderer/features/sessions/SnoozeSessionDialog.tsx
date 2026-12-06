import { useEffect, useRef, useState, type FormEvent } from "react";
import { errorMessage } from "../../../shared/errorMessage";
import type { Session } from "../../../shared/session";
import { getAppSettingsCache } from "../settings/appSettingsCache";
import { initialSnoozeDate } from "./initialSnoozeDate";
import "../modals/modal.css";
import "./snoozeSessionDialog.css";

export function SnoozeSessionDialog({ session, onDismiss }: { session: Session; onDismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [initial] = useState(() => {
    const date = initialSnoozeDate(session.snoozedUntil, getAppSettingsCache());
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return { date, input: local.toISOString().slice(0, 16) };
  });
  const [due, setDue] = useState(initial.input);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { dialog.current?.showModal(); }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const date = due === initial.input ? initial.date : new Date(due);
    if (!(date.getTime() > Date.now())) {
      setError("Choose a time in the future.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await window.birdsong.snoozeSession(session.id, date.toISOString());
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
          Re-pin at (local time)
          <input type="datetime-local" required autoFocus value={due} disabled={saving}
            onChange={(event) => setDue(event.target.value)} />
        </label>
        {error && <p className="snooze-error" role="alert">{error}</p>}
        <div className="snooze-actions">
          <button type="button" className="btn" disabled={saving} onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="submit" className="btn primary" disabled={saving}>{saving ? "Saving…" : "Snooze"}</button>
        </div>
      </form>
    </dialog>
  );
}
