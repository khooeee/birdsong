/** A GitHub PR watch that pins the session when it ends. `merge` waits until the PR is merged or closed. */
export interface PullRequestSnooze {
  url: string;
  condition: "checks" | "approval" | "merge" | "commitStatus";
}
