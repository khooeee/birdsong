import { queryPullRequest } from "./queryPullRequest";

/** An open review thread, described by its first comment. */
export type ReviewThread = { id: string; path: string; line: number | null; author: string; body: string; url: string };

const query = `query($owner: String!, $repo: String!, $number: Int!, $cursor: String) {
  repository(owner: $owner, name: $repo) {
    pullRequest(number: $number) {
      reviewThreads(first: 100, after: $cursor) {
        pageInfo { hasNextPage endCursor }
        nodes {
          id
          isResolved
          path
          line
          comments(first: 1) { nodes { author { login } body url } }
        }
      }
    }
  }
}`;

type Comment = { author: { login: string } | null; body: string; url: string };
type Page = { reviewThreads: {
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
  nodes: Array<{ id: string; isResolved: boolean; path: string; line: number | null; comments: { nodes: Comment[] } }>;
} };

/** Enough pages for any real PR, without looping forever on a bad cursor. */
const MAX_PAGES = 10;

/** The PR's unresolved review threads. Plain PR comments can't be resolved, so they don't count. */
export async function readUnresolvedReviewThreads(url: string): Promise<ReviewThread[]> {
  const threads: ReviewThread[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const pull: Page = await queryPullRequest<Page>(url, query, cursor ? ["-f", `cursor=${cursor}`] : []);
    const { pageInfo, nodes } = pull.reviewThreads;
    for (const { id, isResolved, path, line, comments } of nodes) {
      if (isResolved) continue;
      const first = comments.nodes[0];
      threads.push({ id, path, line, author: first?.author?.login ?? "ghost", body: first?.body ?? "", url: first?.url ?? url });
    }
    if (!pageInfo.hasNextPage || !pageInfo.endCursor) break;
    cursor = pageInfo.endCursor;
  }
  return threads;
}
