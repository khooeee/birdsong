import type { SessionSnooze } from "../../shared/sessionSnooze";
import { localIsoTime } from "../storage/localIsoTime";

/** A pending snooze in snooze_session's own field names, so an agent can read it back or cancel it by id. */
export function snoozeSummary({ id, until, pullRequest, prompts }: SessionSnooze) {
  const prKey = pullRequest?.condition === "approval" ? "pullRequestApprovalUrl" : "pullRequestUrl";
  return {
    id,
    ...(until === undefined ? {} : { at: localIsoTime(new Date(until)) }),
    ...(pullRequest ? { [prKey]: pullRequest.url } : {}),
    ...(prompts?.prompt ? { prompt: prompts.prompt } : {}),
    ...(prompts?.ifPassed ? { promptIfPassed: prompts.ifPassed } : {}),
    ...(prompts?.ifFailed ? { promptIfFailed: prompts.ifFailed } : {}),
  };
}
