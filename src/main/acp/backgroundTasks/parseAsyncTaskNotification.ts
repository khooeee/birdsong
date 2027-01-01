import { isRecord } from "../../../shared/isRecord";
import { nonBlankText } from "../../../shared/nonBlankText";
import type { BackgroundTaskUpdate } from "./BackgroundTaskUpdate";

/** Claude's and Codex's report about a background command; null when it says nothing we show. */
export function parseAsyncTaskNotification(params: unknown): { sessionId: string; update: BackgroundTaskUpdate } | null {
  if (!isRecord(params) || typeof params.sessionId !== "string" || !isRecord(params.update)) return null;
  const update = readUpdate(params.update);
  return update && { sessionId: params.sessionId, update };
}

function readUpdate(raw: Record<string, unknown>): BackgroundTaskUpdate | null {
  const key = nonBlankText(raw.asyncTaskId);
  const outputPath = nonBlankText(raw.outputFilePath);
  if (!key) return null;
  switch (raw.sessionUpdate) {
    case "async_task_spawned":
      return {
        type: "started",
        key,
        name: nonBlankText(raw.name) ?? nonBlankText(raw.description) ?? "Background task",
        canStop: raw.canStop === true,
        kind: raw.taskType === "monitor" ? "monitor" : undefined,
        toolCallId: nonBlankText(raw.toolCallId),
        outputPath,
      };
    case "async_task_progress":
      return outputPath ? { type: "output", key, outputPath } : null;
    case "async_task_state_update": {
      const { state } = raw;
      if (state !== "completed" && state !== "failed" && state !== "stopped") return null;
      return { type: "ended", key, state, outputPath };
    }
    default:
      return null;
  }
}
