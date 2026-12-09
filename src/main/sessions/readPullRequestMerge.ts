import { queryPullRequest } from "./queryPullRequest";

const query = `query($owner: String!, $repo: String!, $number: Int!) {
  repository(owner: $owner, name: $repo) {
    pullRequest(number: $number) { state }
  }
}`;

/** Whether the pull request is still open, merged, or closed without merging. */
export async function readPullRequestMerge(url: string): Promise<{ result: "pending" | "merged" | "closed" }> {
  const { state } = await queryPullRequest<{ state: "OPEN" | "CLOSED" | "MERGED" }>(url, query);
  return { result: state === "MERGED" ? "merged" : state === "CLOSED" ? "closed" : "pending" };
}
