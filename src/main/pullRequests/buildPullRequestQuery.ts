import type { PullRequestLookup } from "./PullRequestLookup";

const FIELDS = `fragment F on PullRequest {
  url number state isDraft headRefOid
  commits(last: 1) { nodes { commit { statusCheckRollup { state } } } }
}`;

/**
 * One GraphQL query for many lookups: field `q<i>` answers `lookups[i]`.
 * Every user-supplied value is a variable, so titles and branch names can't change the query.
 */
export function buildPullRequestQuery(lookups: PullRequestLookup[]): { query: string; variables: Record<string, string> } {
  const params: string[] = [];
  const fields: string[] = [];
  const variables: Record<string, string> = {};
  lookups.forEach((lookup, i) => {
    if (lookup.kind === "url") {
      params.push(`$u${i}: URI!`);
      variables[`u${i}`] = lookup.url;
      fields.push(`q${i}: resource(url: $u${i}) { ... on PullRequest { ...F } }`);
      return;
    }
    params.push(`$o${i}: String!`, `$n${i}: String!`, `$h${i}: String!`);
    Object.assign(variables, { [`o${i}`]: lookup.owner, [`n${i}`]: lookup.name, [`h${i}`]: lookup.branch });
    fields.push(
      `q${i}: repository(owner: $o${i}, name: $n${i}) { pullRequests(headRefName: $h${i}, first: 5, ` +
        `orderBy: {field: CREATED_AT, direction: DESC}) { nodes { ...F } } }`,
    );
  });
  return { query: `query(${params.join(", ")}) {\n${fields.join("\n")}\n}\n${FIELDS}`, variables };
}
