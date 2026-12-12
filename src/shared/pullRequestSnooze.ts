import type { SnoozeType } from "./snoozeTypes";

/** A GitHub PR watch that pins the session when it ends. `merge` waits until the PR is merged or closed. */
export interface PullRequestSnooze {
  url: string;
  /** Display text on session payloads, even for conditions a phone predates. */
  label?: string;
  condition: Extract<SnoozeType, { kind: "pullRequest" }>["key"];
}
