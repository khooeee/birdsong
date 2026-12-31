import type { BackgroundTask } from "./backgroundTask";
import type { Session } from "./session";

/** The background tasks a session's agent still runs. */
export function runningBackgroundTasks({ backgroundTasks }: Pick<Session, "backgroundTasks">): BackgroundTask[] {
  return backgroundTasks?.filter((task) => task.state === "running") ?? [];
}
