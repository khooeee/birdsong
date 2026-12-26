import { githubIssue } from "../../shared/githubIssue";
import { githubPullRequest } from "../../shared/githubPullRequest";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import type { TranscriptItem } from "../../shared/transcript";

/** The pull request or issue a snooze waits on, as the link its notices show. */
export function snoozeLink(snooze: SessionSnooze): TranscriptItem["link"] {
  const target = snooze.kind === "pullRequest" ? githubPullRequest(snooze.url)
    : snooze.kind === "issue" ? githubIssue(snooze.url)
    : undefined;
  return target && { label: target.label, url: target.url };
}
