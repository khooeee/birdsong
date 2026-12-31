import type { BackgroundTask } from "../../../shared/backgroundTask";
import { useBackgroundTaskOutput } from "./useBackgroundTaskOutput";
import "../subagents/subagents.css";
import "./backgroundTasks.css";

/** A task's live output in the right pane. */
export function BackgroundTaskOutput({ sessionId, task }: { sessionId: string; task: BackgroundTask }) {
  const { text, error } = useBackgroundTaskOutput(sessionId, task);
  if (error) return <div className="subagent-rail-empty" role="alert">{error}</div>;
  if (text) return <pre className="background-task-output">{text}</pre>;
  return <div className="subagent-rail-empty">{text === undefined ? "Loading…" : "No output yet."}</div>;
}
