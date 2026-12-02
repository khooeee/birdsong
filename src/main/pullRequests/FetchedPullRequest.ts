import type { SessionPullRequest } from "../../shared/sessionPullRequest";

/** A pull request as GitHub reports it, with the head commit used to match it to a local branch. */
export interface FetchedPullRequest extends Omit<SessionPullRequest, "fromTitle"> {
  headRefOid: string;
}
