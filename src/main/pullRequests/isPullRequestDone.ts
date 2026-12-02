import type { SessionPullRequest } from "../../shared/sessionPullRequest";

/** Merged or closed: GitHub has nothing more to report for it. */
export function isPullRequestDone(pr: Pick<SessionPullRequest, "state">): boolean {
  return pr.state === "merged" || pr.state === "closed";
}
