import type { PullRequestSnooze } from "./pullRequestSnooze";

/** Conditions that follow “Snooze until” in the dialog, link menu and workflow editor. */
export const PULL_REQUEST_SNOOZE_LABELS: Record<PullRequestSnooze["condition"], string> = {
  checks: "GitHub PR checks finish",
  approval: "GitHub PR is approved",
  merge: "GitHub PR is merged/closed",
  commitStatus: "GitHub commit status changes",
};
