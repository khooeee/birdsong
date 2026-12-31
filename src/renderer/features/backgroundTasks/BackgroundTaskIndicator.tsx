import type { Session } from "../../../shared/session";
import { runningBackgroundTasks } from "../../../shared/runningBackgroundTasks";
import { TerminalIcon } from "../icons/TerminalIcon";
import { backgroundTaskTitle } from "./backgroundTaskTitle";
import { backgroundTasksLabel } from "./backgroundTasksLabel";
import "./backgroundTasks.css";

/** Rail mark of a session whose agent left a command running; the tooltip names the commands. */
export function BackgroundTaskIndicator({ session }: { session: Session }) {
  const tasks = runningBackgroundTasks(session);
  if (!tasks.length) return null;
  const label = backgroundTasksLabel(tasks);
  return (
    <span
      className="rail-background-tasks"
      role="status"
      aria-label={label}
      data-tooltip={[label, ...tasks.map(backgroundTaskTitle)].join("\n")}
      data-tooltip-side="right"
    >
      <TerminalIcon />
    </span>
  );
}
