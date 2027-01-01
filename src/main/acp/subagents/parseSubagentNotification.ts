import { isRecord } from "../../../shared/isRecord";
import type { SubagentUpdate } from "./SubagentUpdate";

const optionalString = (value: unknown) => (typeof value === "string" ? value : undefined);

/** Validate a rewritten subagent notification; null when it is not one we understand. */
export function parseSubagentNotification(
  params: unknown,
): { sessionId: string; update: SubagentUpdate } | null {
  if (!isRecord(params)) return null;
  const { sessionId, update } = params;
  if (typeof sessionId !== "string" || !isRecord(update)) return null;
  const subagentSessionId = update.subagentSessionId;
  if (typeof subagentSessionId !== "string" || !subagentSessionId) return null;
  if (update.sessionUpdate === "subagent_spawned") {
    return {
      sessionId,
      update: {
        sessionUpdate: "subagent_spawned",
        subagentSessionId,
        name: optionalString(update.name),
        task: optionalString(update.task),
        prompt: optionalString(update.prompt),
      },
    };
  }
  if (update.sessionUpdate === "subagent_state_update" && typeof update.state === "string") {
    return {
      sessionId,
      update: { sessionUpdate: "subagent_state_update", subagentSessionId, state: update.state },
    };
  }
  return null;
}
