import type { BackgroundTask } from "../../../shared/backgroundTask";

/** Display title for a background task: monitors are labeled as watching. */
export function backgroundTaskTitle(task: Pick<BackgroundTask, "kind" | "name">): string {
  return task.kind === "monitor" ? `Watching: ${task.name}` : task.name;
}
