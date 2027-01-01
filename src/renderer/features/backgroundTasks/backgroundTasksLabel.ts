import type { BackgroundTask } from "../../../shared/backgroundTask";

/** "2 background tasks running", "1 background task running · 2 finished", or how many finished once none runs. */
export function backgroundTasksLabel(tasks: BackgroundTask[]): string {
  const running = tasks.filter((task) => task.state === "running").length;
  const finished = tasks.length - running;
  if (!running) return `${finished} background ${finished === 1 ? "task" : "tasks"} finished`;
  const base = `${running} background ${running === 1 ? "task" : "tasks"} running`;
  return finished ? `${base} · ${finished} finished` : base;
}
