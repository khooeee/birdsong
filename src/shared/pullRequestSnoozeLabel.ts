import { githubPullRequest } from "./githubPullRequest";
import type { PullRequestSnooze } from "./pullRequestSnooze";
import { PULL_REQUEST_TYPES } from "./pullRequestTypes";

export function pullRequestSnoozeLabel({ condition, url }: PullRequestSnooze): string {
  const label = githubPullRequest(url)?.label ?? url;
  if (condition === "merge") return `Waiting for ${label} to merge or close`;
  return `Waiting for ${PULL_REQUEST_TYPES[condition].name} on ${label}`;
}
