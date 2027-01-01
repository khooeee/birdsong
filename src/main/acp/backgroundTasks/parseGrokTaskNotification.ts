import { isRecord } from "../../../shared/isRecord";
import { nonBlankText } from "../../../shared/nonBlankText";
import type { BackgroundTaskUpdate } from "./BackgroundTaskUpdate";

/** Grok's report that a command moved to the background or ended; null when it says nothing we show. */
export function parseGrokTaskNotification(params: unknown): { sessionId: string; update: BackgroundTaskUpdate } | null {
  if (!isRecord(params) || typeof params.sessionId !== "string" || !isRecord(params.update)) return null;
  const { sessionId, update: raw } = params;
  if (raw.sessionUpdate === "task_backgrounded") {
    const key = nonBlankText(raw.task_id);
    if (!key) return null;
    return {
      sessionId,
      update: {
        type: "started",
        key,
        name: nonBlankText(raw.description) ?? nonBlankText(raw.command) ?? "Background task",
        canStop: true,
        toolCallId: nonBlankText(raw.tool_call_id),
        outputPath: nonBlankText(raw.output_file),
      },
    };
  }
  const task = raw.task_snapshot;
  const key = isRecord(task) ? nonBlankText(task.task_id) : undefined;
  if (raw.sessionUpdate !== "task_completed" || !isRecord(task) || !key) return null;
  const failed = !!task.signal || (typeof task.exit_code === "number" && task.exit_code !== 0);
  const state = task.explicitly_killed === true ? "stopped" : failed ? "failed" : "completed";
  return { sessionId, update: { type: "ended", key, state, outputPath: nonBlankText(task.output_file) } };
}
