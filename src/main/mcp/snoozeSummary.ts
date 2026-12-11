import type { SessionSnooze } from "../../shared/sessionSnooze";
import { localIsoTime } from "../storage/localIsoTime";

/** A pending snooze in snooze_session's own field names, so an agent can read it back or cancel it by id. */
export function snoozeSummary({ id, until, pullRequest, afterSession, prompt }: SessionSnooze) {
  const prKey =
    pullRequest?.condition === "approval" ? "pullRequestApprovalUrl" :
    pullRequest?.condition === "merge" ? "pullRequestMergeUrl" :
    pullRequest?.condition === "commitStatus" ? "pullRequestCommitStatusUrl" :
    "pullRequestUrl";
  return {
    id,
    ...(until === undefined ? {} : { at: localIsoTime(new Date(until)) }),
    ...(pullRequest ? { [prKey]: pullRequest.url } : {}),
    ...(afterSession ? { afterSessionId: afterSession.sessionId } : {}),
    ...(prompt ? { prompt } : {}),
  };
}
