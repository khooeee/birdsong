import type { SessionSnooze } from "../../shared/sessionSnooze";
import { localIsoTime } from "../storage/localIsoTime";

const PULL_REQUEST_KEYS = {
  checks: "pullRequestUrl",
  approval: "pullRequestApprovalUrl",
  merge: "pullRequestMergeUrl",
  commitStatus: "pullRequestCommitStatusUrl",
} as const;

/** A snooze in snooze_session's own field names, so an agent can read it back or set it again. */
export function snoozeSummary(snooze: SessionSnooze) {
  const prompt = snooze.prompt ? { prompt: snooze.prompt } : {};
  if (snooze.kind === "time") return { at: localIsoTime(new Date(snooze.until)), ...prompt };
  if (snooze.kind === "session") return { afterSessionId: snooze.sessionId, ...prompt };
  if (snooze.kind === "manual") return { group: snooze.group, ...prompt };
  return { [PULL_REQUEST_KEYS[snooze.condition]]: snooze.url, ...prompt };
}
