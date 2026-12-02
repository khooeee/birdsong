import type { SessionPullRequest } from "../../../shared/sessionPullRequest";

const STATES: Record<SessionPullRequest["state"], string> = {
  open: "open",
  draft: "draft",
  merged: "merged",
  closed: "closed",
};

const CHECKS: Record<NonNullable<SessionPullRequest["checks"]>, string> = {
  pending: "checks running",
  passing: "checks passing",
  failing: "checks failing",
};

/** "PR #12 open, checks passing" — CI only matters while the pull request is open. */
export function pullRequestLabel(pr: SessionPullRequest): string {
  const label = `PR #${pr.number} ${STATES[pr.state]}`;
  const open = pr.state === "open" || pr.state === "draft";
  return open && pr.checks ? `${label}, ${CHECKS[pr.checks]}` : label;
}
