import type { SessionSnooze } from "../../shared/sessionSnooze";
import { readSessionSnooze } from "../storage/readSessionSnooze";

/**
 * A snooze saved in its old shape, `{ until? | pullRequest?: { url, condition } | afterSession?: { sessionId, title },
 * prompt? }`, as it is shaped now; undefined when it is damaged.
 */
export function legacySnooze(entry: unknown): SessionSnooze | undefined {
  if (!entry || typeof entry !== "object") return undefined;
  const { until, pullRequest, afterSession, prompt } = entry as Record<string, unknown>;
  const trigger =
    pullRequest && typeof pullRequest === "object" ? { kind: "pullRequest", ...pullRequest } :
    afterSession && typeof afterSession === "object" ? { kind: "session", ...afterSession } :
    { kind: "time", until };
  return readSessionSnooze({ ...trigger, prompt });
}
