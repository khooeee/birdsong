import { githubLink } from "./githubLink";

/** A pull request link on any GitHub server; undefined for anything else. */
export function githubPullRequest(value: unknown) {
  return githubLink(value, "pull");
}
