import type { SnoozeType } from "./snoozeTypes";

/** Input for a new snooze that watches a GitHub PR. */
export interface PullRequestSnoozeRequest {
  type: Extract<SnoozeType, { kind: "pullRequest" }>["type"];
  inputs: { url: string };
  rememberPullRequest?: boolean;
}
