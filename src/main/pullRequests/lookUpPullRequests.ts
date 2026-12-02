import { isRecord } from "../../shared/isRecord";
import { buildPullRequestQuery } from "./buildPullRequestQuery";
import type { FetchedPullRequest } from "./FetchedPullRequest";
import { parsePullRequestNode } from "./parsePullRequestNode";
import type { PullRequestLookup } from "./PullRequestLookup";
import { runGhGraphql } from "./runGhGraphql";

/** Keeps each query well under GitHub's node limits. */
const CHUNK = 40;

function answer(lookup: PullRequestLookup, value: unknown): FetchedPullRequest[] {
  if (lookup.kind === "url") {
    const pr = parsePullRequestNode(value);
    return pr ? [pr] : [];
  }
  const connection = isRecord(value) && isRecord(value.pullRequests) ? value.pullRequests.nodes : null;
  if (!Array.isArray(connection)) return [];
  return connection.flatMap((node) => parsePullRequestNode(node) ?? []);
}

/**
 * Answers each lookup with the pull requests GitHub found (newest first for branches), in order.
 * A lookup GitHub can't resolve (no access, no such repo) answers empty; `gh` failing rejects.
 */
export async function lookUpPullRequests(lookups: PullRequestLookup[]): Promise<FetchedPullRequest[][]> {
  const answers: FetchedPullRequest[][] = [];
  for (let start = 0; start < lookups.length; start += CHUNK) {
    const chunk = lookups.slice(start, start + CHUNK);
    const { query, variables } = buildPullRequestQuery(chunk);
    const data = await runGhGraphql(query, variables);
    chunk.forEach((lookup, i) => answers.push(answer(lookup, data[`q${i}`])));
  }
  return answers;
}
