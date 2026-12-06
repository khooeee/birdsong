import { queryPullRequest } from "./queryPullRequest";

const query = `query($owner: String!, $repo: String!, $number: Int!, $cursor: String) {
  repository(owner: $owner, name: $repo) {
    pullRequest(number: $number) {
      state
      reviewDecision
      latestOpinionatedReviews(first: 100, after: $cursor) {
        nodes { state }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
}`;

type PullRequest = {
  state: "OPEN" | "CLOSED" | "MERGED";
  reviewDecision: "APPROVED" | "CHANGES_REQUESTED" | "REVIEW_REQUIRED" | null;
  latestOpinionatedReviews: {
    nodes: Array<{ state: string } | null> | null;
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  } | null;
};

export async function readPullRequestApproval(url: string): Promise<{
  result: "pending" | "approved" | "closed" | "merged";
}> {
  let cursor: string | undefined;
  for (;;) {
    const pull = await queryPullRequest<PullRequest>(url, query, cursor ? ["-f", `cursor=${cursor}`] : []);
    if (pull.state === "MERGED") return { result: "merged" };
    if (pull.state === "CLOSED") return { result: "closed" };
    if (pull.reviewDecision === "APPROVED") return { result: "approved" };
    if (pull.reviewDecision !== null) return { result: "pending" };

    // Repositories without required reviews can still receive approvals.
    const reviews = pull.latestOpinionatedReviews;
    if (reviews?.nodes?.some((review) => review?.state === "APPROVED")) return { result: "approved" };
    if (!reviews?.pageInfo.hasNextPage) return { result: "pending" };
    const { endCursor } = reviews.pageInfo;
    if (!endCursor || endCursor === cursor) throw new Error("GitHub could not load all reviews for this pull request.");
    cursor = endCursor;
  }
}
