import type { SessionSnooze } from "../../shared/sessionSnooze";
import { localIsoTime } from "../storage/localIsoTime";

/** A pending snooze in snooze_session's own field names, so an agent can read it back or cancel it by id. */
export function snoozeSummary({ id, until, pullRequest, prompt }: SessionSnooze) {
  const prKey = pullRequest?.condition === "approval" ? "pullRequestApprovalUrl" : "pullRequestUrl";
  return {
    id,
    ...(until === undefined ? {} : { at: localIsoTime(new Date(until)) }),
    ...(pullRequest ? { [prKey]: pullRequest.url } : {}),
    ...(prompt ? { prompt } : {}),
  };
}
