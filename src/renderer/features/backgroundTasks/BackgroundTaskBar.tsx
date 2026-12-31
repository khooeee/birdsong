import { useState } from "react";
import type { BackgroundTask } from "../../../shared/backgroundTask";
import { ChevronIcon } from "../explorer/ChevronIcon";
import { BackgroundTaskRow } from "./BackgroundTaskRow";
import { backgroundTasksLabel } from "./backgroundTasksLabel";
import "../chat/composerBar.css";
import "./backgroundTasks.css";

/** The commands the session's agent left running, above the composer. Finished ones stay until the next message. */
export function BackgroundTaskBar({ sessionId, tasks, openTaskId, onOpenTask }: {
  sessionId: string;
  tasks: BackgroundTask[];
  /** The task whose output the right pane shows. */
  openTaskId: string | null;
  onOpenTask: (taskId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="composer-bar">
      <div className="composer-bar-row">
        <button type="button" className="composer-bar-summary" aria-expanded={open} onClick={() => setOpen(!open)}>
          <ChevronIcon />
          <span>{backgroundTasksLabel(tasks)}</span>
        </button>
      </div>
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
