import { CHECKS_AND_COMMENTS_ROUNDS } from "./checksAndCommentsRounds";
import { githubPullRequest } from "./githubPullRequest";
import type { PullRequestSnooze } from "./pullRequestSnooze";
import { PULL_REQUEST_TYPES } from "./pullRequestTypes";

export function pullRequestSnoozeLabel({ condition, url, round, fixing }: PullRequestSnooze): string {
  const label = githubPullRequest(url)?.label ?? url;
  if (condition === "merge") return `Waiting for ${label} to merge or close`;
  const { name } = PULL_REQUEST_TYPES[condition];
  if (condition !== "checksAndComments" || !round) return `Waiting for ${name} on ${label}`;
  return `${fixing ? "Fixing" : "Waiting for"} ${name} on ${label} · round ${round} of ${CHECKS_AND_COMMENTS_ROUNDS}`;
}
