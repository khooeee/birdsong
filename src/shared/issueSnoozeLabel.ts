import { githubIssue } from "./githubIssue";
import type { IssueSnooze } from "./issueSnooze";

export function issueSnoozeLabel({ url }: IssueSnooze): string {
  return `Waiting for changes on ${githubIssue(url)?.label ?? url}`;
}
