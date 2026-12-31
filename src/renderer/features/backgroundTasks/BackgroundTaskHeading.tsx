import type { BackgroundTask } from "../../../shared/backgroundTask";
import { useBackgroundTaskStatus } from "./useBackgroundTaskStatus";
import "../subagents/subagents.css";

/** Right-pane title for a task's output: its name, state and running time. */
export function BackgroundTaskHeading({ task }: { task: BackgroundTask }) {
  const status = useBackgroundTaskStatus(task);
  return (
    <div className="subagent-rail-heading">
      <h2 className="subagent-rail-name" data-tooltip={task.name}>{task.name}</h2>
      <div className="subagent-rail-meta">{status}</div>
    </div>
  );
}
