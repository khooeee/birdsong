import { queryPullRequest } from "./queryPullRequest";

const query = `query($owner: String!, $repo: String!, $number: Int!) {
  repository(owner: $owner, name: $repo) {
    pullRequest(number: $number) {
      state
      mergeCommit {
        oid
        status {
          state
          contexts { state }
        }
      }
    }
  }
}`;

type PullRequest = {
  state: "OPEN" | "CLOSED" | "MERGED";
  mergeCommit: {
    oid: string;
    status: { state: string; contexts: Array<{ state: string }> } | null;
  } | null;
};

/** Combined commit status on the PR's merge commit; check runs stay out of it. */
export async function readPullRequestCommitStatus(url: string): Promise<{
  head: string;
  result: "pending" | "empty" | "passed" | "failed" | "closed";
}> {
  const pull = await queryPullRequest<PullRequest>(url, query);
  if (pull.state === "CLOSED") return { head: pull.mergeCommit?.oid ?? "", result: "closed" };
  const commit = pull.mergeCommit;
  if (!commit) return { head: "", result: "pending" };
  const head = commit.oid;
  if (!commit.status || commit.status.contexts.length === 0) return { head, result: "empty" };
  if (commit.status.state === "SUCCESS") return { head, result: "passed" };
  if (commit.status.state === "FAILURE" || commit.status.state === "ERROR") return { head, result: "failed" };
  return { head, result: "pending" };
}
