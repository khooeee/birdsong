import { isRecord } from "../../shared/isRecord";
import type { SessionPullRequest } from "../../shared/sessionPullRequest";
import type { FetchedPullRequest } from "./FetchedPullRequest";

function checksFrom(rollup: unknown): SessionPullRequest["checks"] {
  const state = isRecord(rollup) ? rollup.state : null;
  if (state === "SUCCESS") return "passing";
  if (state === "FAILURE" || state === "ERROR") return "failing";
  if (state === "PENDING" || state === "EXPECTED") return "pending";
  return undefined;
}

function stateFrom(state: unknown, isDraft: unknown): SessionPullRequest["state"] | null {
  if (state === "MERGED") return "merged";
  if (state === "CLOSED") return "closed";
  if (state === "OPEN") return isDraft === true ? "draft" : "open";
  return null;
}

/** A `PullRequest` GraphQL node (see buildPullRequestQuery), or null when it isn't one. */
export function parsePullRequestNode(node: unknown): FetchedPullRequest | null {
  if (!isRecord(node) || typeof node.url !== "string" || typeof node.number !== "number") return null;
  const state = stateFrom(node.state, node.isDraft);
  if (!state) return null;
  const commits = isRecord(node.commits) && Array.isArray(node.commits.nodes) ? node.commits.nodes : [];
  const commit = isRecord(commits[0]) && isRecord(commits[0].commit) ? commits[0].commit : null;
  const checks = checksFrom(commit?.statusCheckRollup);
  return {
    url: node.url,
    number: node.number,
    state,
    ...(checks ? { checks } : {}),
    headRefOid: typeof node.headRefOid === "string" ? node.headRefOid : "",
  };
}
