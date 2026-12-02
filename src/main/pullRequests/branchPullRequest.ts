import type { FetchedPullRequest } from "./FetchedPullRequest";
import type { FolderBranch } from "./FolderBranch";

/**
 * The pull request for a local branch: an open one with that head, else a merged or closed one
 * whose head is the local commit. A reused branch name never picks up an old, unrelated pull request.
 */
export function branchPullRequest(branch: FolderBranch, found: FetchedPullRequest[]): FetchedPullRequest | null {
  return found.find((pr) => pr.state === "open" || pr.state === "draft")
    ?? found.find((pr) => pr.headRefOid === branch.sha)
    ?? null;
}
