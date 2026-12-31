import { useState } from "react";
import type { BackgroundTask } from "../../../shared/backgroundTask";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import { SubagentStateIcon } from "../subagents/SubagentStateIcon";
import { backgroundTaskTitle } from "./backgroundTaskTitle";
import { useBackgroundTaskStatus } from "./useBackgroundTaskStatus";

/** One task in the bar: click it for its output. Stop shows when the agent can stop it. */
export function BackgroundTaskRow({ sessionId, task, shown, onOpen }: {
  sessionId: string;
  task: BackgroundTask;
  shown: boolean;
  onOpen: (taskId: string) => void;
}) {
  const status = useBackgroundTaskStatus(task);
  const [stopping, setStopping] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
      </div>
      {error && task.state === "running" && <div className="composer-bar-error" role="alert">{error}</div>}
    </li>
  );
}
