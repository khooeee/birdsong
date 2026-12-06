import { queryPullRequest } from "./queryPullRequest";

// The PR state and check counts come from the same snapshot of the head commit.
// Counts cover the whole rollup, including PRs with more than 100 checks.
const query = `query($owner: String!, $repo: String!, $number: Int!) {
  repository(owner: $owner, name: $repo) {
    pullRequest(number: $number) {
      state
      headRefOid
      commits(last: 1) {
        nodes {
          commit {
            oid
            statusCheckRollup {
              state
              contexts {
                totalCount
                checkRunCountsByState { state count }
                statusContextCountsByState { state count }
              }
            }
          }
        }
      }
    }
  }
}`;

type StateCount = { state: string; count: number };
type PullRequest = {
  state: "OPEN" | "CLOSED" | "MERGED";
  headRefOid: string;
  commits: { nodes: Array<{ commit: {
    oid: string;
    statusCheckRollup: {
      state: string;
      contexts: {
        totalCount: number;
        checkRunCountsByState: StateCount[] | null;
        statusContextCountsByState: StateCount[] | null;
      };
    } | null;
  } }> };
};

const passing = new Set(["SUCCESS", "NEUTRAL", "SKIPPED", "COMPLETED"]);
const failing = new Set([
  "FAILURE", "ERROR", "ACTION_REQUIRED", "CANCELLED", "STALE", "STARTUP_FAILURE", "TIMED_OUT",
]);

export async function readPullRequestChecks(url: string): Promise<{
  head: string;
  result: "pending" | "empty" | "passed" | "failed" | "closed" | "merged";
}> {
  const pull = await queryPullRequest<PullRequest>(url, query);
  const head = pull.headRefOid;
  if (pull.state === "MERGED") return { head, result: "merged" };
  if (pull.state === "CLOSED") return { head, result: "closed" };

  const commit = pull.commits.nodes[0]?.commit;
  if (!commit || commit.oid !== head) return { head, result: "pending" };
  const rollup = commit.statusCheckRollup;
  if (!rollup) return { head, result: "empty" };

  const { totalCount, checkRunCountsByState, statusContextCountsByState } = rollup.contexts;
  if (totalCount === 0) return { head, result: "empty" };
  const counts = [...(checkRunCountsByState ?? []), ...(statusContextCountsByState ?? [])];
  if (counts.reduce((sum, { count }) => sum + count, 0) !== totalCount) return { head, result: "pending" };
  const states = counts.filter(({ count }) => count > 0).map(({ state }) => state);
  if (rollup.state === "PENDING" || rollup.state === "EXPECTED" ||
      states.some((state) => !passing.has(state) && !failing.has(state))) {
    return { head, result: "pending" };
  }
  const failed = failing.has(rollup.state) || states.some((state) => failing.has(state));
  return { head, result: failed ? "failed" : "passed" };
}
