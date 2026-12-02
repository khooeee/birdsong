/** One question for GitHub: a pull request by URL, or the pull requests whose head is a branch. */
export type PullRequestLookup =
  | { kind: "url"; url: string }
  | { kind: "branch"; owner: string; name: string; branch: string };
