import type { BackgroundTask } from "../../../shared/backgroundTask";
import { backgroundTaskTitle } from "./backgroundTaskTitle";
import { useBackgroundTaskStatus } from "./useBackgroundTaskStatus";
import "../subagents/subagents.css";
import "./backgroundTasks.css";

/** Right-pane title for a task's output: its name, what a monitor watches, state and running time. */
export function BackgroundTaskHeading({ task }: { task: BackgroundTask }) {
  const status = useBackgroundTaskStatus(task);
  const title = backgroundTaskTitle(task);
  return (
    <div className="subagent-rail-heading">
      <h2 className="subagent-rail-name" data-tooltip={title}>{title}</h2>
      <div className="subagent-rail-meta">{status}</div>
      {task.target && (
        <div className="subagent-rail-meta background-task-heading-target" data-tooltip={task.target}>{task.target}</div>
      )}
    </div>
  );
}
