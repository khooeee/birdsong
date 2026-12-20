import { readPullRequestChecks } from "./readPullRequestChecks";
import { readUnresolvedReviewThreads, type ReviewThread } from "./readUnresolvedReviewThreads";

/** Checks on the latest commit and, once they are done on an open PR, its unresolved review threads. */
export async function readPullRequestChecksAndComments(url: string): Promise<
  Awaited<ReturnType<typeof readPullRequestChecks>> & { threads: ReviewThread[] }
> {
  const checks = await readPullRequestChecks(url);
  const done = checks.result !== "pending" && checks.result !== "merged" && checks.result !== "closed";
  return { ...checks, threads: done ? await readUnresolvedReviewThreads(url) : [] };
}
