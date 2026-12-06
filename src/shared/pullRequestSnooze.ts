/** A GitHub PR watch, with the session's pin state before snoozing. */
export interface PullRequestSnooze {
  url: string;
  repin: boolean;
  condition: "checks" | "approval";
}
