import type { SessionSnooze } from "../../shared/sessionSnooze";
import { isRecord } from "../../shared/isRecord";
import { readSessionSnooze } from "../storage/readSessionSnooze";

/**
 * A snooze saved in its old shape, `{ until? | pullRequest?: { url, condition } | afterSession?: { sessionId, title } }`,
 * as it is shaped now; undefined when it is damaged.
 */
export function legacySnooze(entry: unknown): SessionSnooze | undefined {
  if (!isRecord(entry)) return undefined;
  const { until, pullRequest, afterSession } = entry;
  const trigger =
    isRecord(pullRequest) ? { kind: "pullRequest", ...pullRequest } :
    isRecord(afterSession) ? { kind: "session", ...afterSession } :
    { kind: "time", until };
  return readSessionSnooze(trigger);
}
