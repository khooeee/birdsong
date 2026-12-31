import type { BackgroundTask } from "../../../shared/backgroundTask";

/** "2 background tasks running", or how many finished once none runs. */
export function backgroundTasksLabel(tasks: BackgroundTask[]): string {
  const running = tasks.filter((task) => task.state === "running").length;
  const count = running || tasks.length;
  return `${count} background ${count === 1 ? "task" : "tasks"} ${running ? "running" : "finished"}`;
}
