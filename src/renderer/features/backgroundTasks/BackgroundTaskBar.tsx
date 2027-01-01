import { useState } from "react";
import type { BackgroundTask } from "../../../shared/backgroundTask";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import { ChevronIcon } from "../explorer/ChevronIcon";
import { BackgroundTaskRow } from "./BackgroundTaskRow";
import { backgroundTasksLabel } from "./backgroundTasksLabel";
import "../chat/composerBar.css";
import "./backgroundTasks.css";

/** The commands the session's agent left running, above the composer. Finished ones stay until cleared or the next message. */
export function BackgroundTaskBar({ sessionId, tasks, openTaskId, onOpenTask }: {
  sessionId: string;
  tasks: BackgroundTask[];
  /** The task whose output the right pane shows. */
  openTaskId: string | null;
  onOpenTask: (taskId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasRunning = tasks.some((task) => task.state === "running");
  const hasFinished = tasks.some((task) => task.state !== "running");

  const clearFinished = async () => {
    setClearing(true);
    setError(null);
    try {
      await window.birdsong.clearBackgroundTasks(sessionId);
    } catch (err) {
      setError(ipcErrorMessage(err));
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="composer-bar">
      <div className="composer-bar-row">
        <button type="button" className="composer-bar-summary" aria-expanded={open} onClick={() => setOpen(!open)}>
          <ChevronIcon />
          <span>{backgroundTasksLabel(tasks)}</span>
        </button>
        {hasFinished && (
          <button
            type="button"
            className="btn"
            disabled={clearing}
            data-tooltip="Clear finished background tasks"
            onClick={() => void clearFinished()}
          >
            {hasRunning ? "Clear finished" : "Clear"}
          </button>
        )}
      </div>
      {error && hasFinished && <div className="composer-bar-error" role="alert">{error}</div>}
      {open && (
        <ul className="background-task-list">
          {tasks.map((task) => (
            <BackgroundTaskRow key={task.id} sessionId={sessionId} task={task}
              shown={task.id === openTaskId} onOpen={onOpenTask} />
          ))}
        </ul>
      )}
    </div>
  );
}
