/** A GitHub PR watch that pins the session when it ends. */
export interface PullRequestSnooze {
  url: string;
  condition: "checks" | "approval";
}
