import { useEffect, useState } from "react";
import { errorMessage } from "../../../shared/errorMessage";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import type { Reminder } from "../../../shared/reminder";
import type { ReminderInput } from "../../../shared/reminderInput";
import { ReminderForm } from "./ReminderForm";
import "./reminders.css";

export function RemindersSettings({ active, busy, setBusy }: {
  active: boolean;
  busy: boolean;
  setBusy: (busy: boolean) => void;
}) {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [done, setDone] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [readErrors, setReadErrors] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Reminder | null | undefined>(undefined);
  const [revision, setRevision] = useState(0);
  const blocked = busy || loading || readErrors.length > 0;

  // Refresh while visible to pick up changes from agents, voice, and fired reminders.
  useEffect(() => {
    if (!active) return;
    setLoading(true);
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      try {
        const result = await window.birdsong.listReminders();
        if (stopped) return;
        setReminders(result.reminders);
        setDone(result.done);
        setReadErrors(result.errors);
      } catch (err) {
        if (!stopped) setReadErrors([errorMessage(err)]);
      } finally {
        if (!stopped) {
          setLoading(false);
          timer = setTimeout(() => void refresh(), 1000);
        }
      }
    };
    void refresh();
    return () => { stopped = true; clearTimeout(timer); };
  }, [active, revision]);

  const mutate = async (action: () => Promise<unknown>, saved = false) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      if (saved) setEditing(undefined);
    } catch (err) {
      setError(ipcErrorMessage(err));
    } finally {
      setBusy(false);
      setLoading(true);
      setRevision((value) => value + 1);
    }
  };
  const save = (input: ReminderInput) => mutate(() => window.birdsong.saveReminder(input), true);

  return (
    <div className="settings-fields" onKeyDown={(event) => {
      if (event.key === "Escape" && editing !== undefined && !busy && !event.nativeEvent.isComposing) {
        event.preventDefault();
        setEditing(undefined);
      }
    }}>
      {readErrors.length > 0 && <div className="reminders-error" role="alert">{readErrors.join("; ")}</div>}
      {error && <div className="reminders-error" role="alert">{error}</div>}
      {loading && reminders.length === 0 && done.length === 0 ? <p>Loading reminders…</p> : (
        reminders.length === 0 && readErrors.length === 0 && <p className="reminders-empty">No pending reminders.</p>
      )}
      <ul className="reminders-list">
        {reminders.map((reminder) => (
          <li key={reminder.id} className="reminder-row">
            <div className="reminder-details">
              <p>{reminder.message}</p>
              <time dateTime={reminder.dueAt}>{new Date(reminder.dueAt).toLocaleString()}</time>
            </div>
            <div className="reminder-actions">
              <button type="button" className="btn" disabled={blocked} onClick={() => {
                setError(null);
                setEditing(reminder);
              }}>Edit</button>
              <button type="button" className="btn" disabled={blocked} aria-label={`Cancel reminder: ${reminder.message}`}
                onClick={() => void mutate(() => window.birdsong.cancelReminder(reminder.id))}>Cancel reminder</button>
            </div>
          </li>
        ))}
      </ul>
      {done.length > 0 && (
        <>
          <p className="reminders-heading">Triggered</p>
          <ul className="reminders-list">
            {done.map((reminder) => {
              const when = reminder.triggeredAt ?? reminder.dueAt;
              return (
                <li key={reminder.id} className="reminder-row">
                  <div className="reminder-details">
                    <p>{reminder.message}</p>
                    <time dateTime={when}>Triggered {new Date(when).toLocaleString()}</time>
                  </div>
                  <div className="reminder-actions">
                    <button type="button" className="btn" disabled={blocked}
                      aria-label={`Delete triggered reminder: ${reminder.message}`}
                      onClick={() => void mutate(() => window.birdsong.deleteTriggeredReminder(reminder.id))}>Delete</button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {editing !== undefined ? (
        <ReminderForm key={editing?.id ?? "new"} reminder={editing} busy={blocked} onSave={save}
          onCancel={() => setEditing(undefined)} />
      ) : (
        <button type="button" className="btn primary" disabled={blocked} onClick={() => {
          setError(null);
          setEditing(null);
        }}>Add reminder</button>
      )}
    </div>
  );
}
