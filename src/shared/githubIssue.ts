import { githubLink } from "./githubLink";

/** An issue link on any GitHub server; undefined for anything else. */
export function githubIssue(value: unknown) {
  return githubLink(value, "issues");
}
