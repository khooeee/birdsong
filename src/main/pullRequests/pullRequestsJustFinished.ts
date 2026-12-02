import type { SessionPullRequest } from "../../shared/sessionPullRequest";
import { isPullRequestDone } from "./isPullRequestDone";

/**
 * Every linked pull request is now merged or closed, and one of them was open before this refresh.
 * Only that change unpins, so re-pinning a finished session keeps it pinned.
 */
export function pullRequestsJustFinished(previous: SessionPullRequest[], next: SessionPullRequest[]): boolean {
  if (next.length === 0 || !next.every(isPullRequestDone)) return false;
  const nextUrls = new Set(next.map((pr) => pr.url.toLowerCase()));
  return previous.some((pr) => !isPullRequestDone(pr) && nextUrls.has(pr.url.toLowerCase()));
}
