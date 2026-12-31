import { isRecord } from "../../../shared/isRecord";
import type { BackgroundTaskUpdate } from "./BackgroundTaskUpdate";

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value : undefined);

/** Claude's and Codex's report about a background command; null when it says nothing we show. */
export function parseAsyncTaskNotification(params: unknown): { sessionId: string; update: BackgroundTaskUpdate } | null {
  if (!isRecord(params) || typeof params.sessionId !== "string" || !isRecord(params.update)) return null;
  const update = readUpdate(params.update);
  return update && { sessionId: params.sessionId, update };
}

function readUpdate(raw: Record<string, unknown>): BackgroundTaskUpdate | null {
  const key = text(raw.asyncTaskId);
  const outputPath = text(raw.outputFilePath);
  if (!key) return null;
  switch (raw.sessionUpdate) {
    case "async_task_spawned":
      return {
        type: "started",
        key,
        name: text(raw.name) ?? text(raw.description) ?? "Background task",
        canStop: raw.canStop === true,
        kind: raw.taskType === "monitor" ? "monitor" : undefined,
        toolCallId: text(raw.toolCallId),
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
