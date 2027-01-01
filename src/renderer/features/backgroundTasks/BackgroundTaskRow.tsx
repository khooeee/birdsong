import { useEffect, useState } from "react";
import type { BackgroundTask } from "../../../shared/backgroundTask";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import { SubagentStateIcon } from "../subagents/SubagentStateIcon";
import { backgroundTaskTitle } from "./backgroundTaskTitle";
import { useBackgroundTaskStatus } from "./useBackgroundTaskStatus";

/** One task in the bar: click it for its output. Stop shows while stoppable; Clear shows once finished. */
export function BackgroundTaskRow({ sessionId, task, shown, onOpen }: {
  sessionId: string;
  task: BackgroundTask;
  shown: boolean;
  onOpen: (taskId: string) => void;
}) {
  const status = useBackgroundTaskStatus(task);
  const [stopping, setStopping] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setError(null);
  }, [task.state]);

  const stop = async () => {
    setStopping(true);
    setError(null);
    try {
      if (await window.birdsong.stopBackgroundTask(sessionId, task.id)) return;
      setError("The agent didn't stop it. It may have just ended.");
    } catch (err) {
      setError(ipcErrorMessage(err));
    }
    setStopping(false);
  };

  const clear = async () => {
    setClearing(true);
    setError(null);
    try {
      if (await window.birdsong.clearBackgroundTasks(sessionId, task.id)) return;
      setError("That task is still running.");
    } catch (err) {
      setError(ipcErrorMessage(err));
    }
    setClearing(false);
  };

  const title = backgroundTaskTitle(task);
  const noOutputTip = task.webSocket ? "No output for web connections" : "No output yet";

  return (
    <li>
      <div className="composer-bar-row">
        <button type="button" className="background-task-open" disabled={!task.hasOutput} aria-pressed={shown}
          data-tooltip={task.hasOutput ? "Show output" : noOutputTip} onClick={() => onOpen(task.id)}>
          <SubagentStateIcon state={task.state} />
          <span className="background-task-label">
            <span className="background-task-name">{title}</span>
            {task.target && <span className="background-task-target">{task.target}</span>}
          </span>
          <span className="background-task-status">{status}</span>
        </button>
        {task.canStop && (
          <button type="button" className="btn" disabled={stopping} onClick={() => void stop()}>Stop</button>
        )}
        {task.state !== "running" && (
          <button type="button" className="btn" disabled={clearing} data-tooltip="Clear task" onClick={() => void clear()}>
            Clear
          </button>
        )}
      </div>
      {error && <div className="composer-bar-error" role="alert">{error}</div>}
    </li>
  );
}
