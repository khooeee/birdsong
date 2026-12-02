import type { SessionPullRequest } from "../../shared/sessionPullRequest";
import type { FetchedPullRequest } from "./FetchedPullRequest";

type Input = {
  previous: SessionPullRequest[];
  /** Canonical pull request URLs in the title now. */
  titleUrls: string[];
  /** Latest state by lowercased URL, for URL lookups. */
  fetched: Map<string, FetchedPullRequest>;
  /** Pull requests of the session's checked-out branches (empty when branches weren't read). */
  branchPrs: FetchedPullRequest[];
};

const key = (url: string) => url.toLowerCase();

function toSession(pr: SessionPullRequest | FetchedPullRequest, fromTitle: boolean): SessionPullRequest {
  return {
    url: pr.url,
    number: pr.number,
    state: pr.state,
    ...(pr.checks ? { checks: pr.checks } : {}),
    ...(fromTitle ? { fromTitle: true } : {}),
  };
}

/**
 * A session's linked pull requests after a refresh. Branch links stick, so a pull request stays
 * linked after its worktree is removed; title links last while the title has the URL. Entries GitHub
 * didn't answer for keep their last known state.
 */
export function nextSessionPullRequests({ previous, titleUrls, fetched, branchPrs }: Input): SessionPullRequest[] {
  const titleKeys = new Set(titleUrls.map(key));
  const branchByKey = new Map(branchPrs.map((pr) => [key(pr.url), pr]));
  const next = new Map<string, SessionPullRequest>();
  for (const pr of previous) {
    const k = key(pr.url);
    const sticky = !pr.fromTitle || branchByKey.has(k);
    if (!sticky && !titleKeys.has(k)) continue;
    next.set(k, toSession(branchByKey.get(k) ?? fetched.get(k) ?? pr, !sticky));
  }
  for (const url of titleUrls) {
    const found = fetched.get(key(url));
    if (found && !next.has(key(found.url)) && !next.has(key(url))) next.set(key(found.url), toSession(found, true));
  }
  for (const pr of branchPrs) {
    if (!next.has(key(pr.url))) next.set(key(pr.url), toSession(pr, false));
  }
  return [...next.values()];
}
