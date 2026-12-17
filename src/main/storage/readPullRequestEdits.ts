import { githubPullRequest } from "../../shared/githubPullRequest";
import { isRecord } from "../../shared/isRecord";
import type { ManagedSession } from "../sessions/ManagedSession";

export function readPullRequestEdits(value: unknown): ManagedSession["pullRequestEdits"] {
  if (!isRecord(value)) return undefined;
  return Object.fromEntries(Object.entries(value).flatMap(([url, action]) => {
    const pr = githubPullRequest(url);
    return pr && (action === "added" || action === "removed") ? [[pr.url, action]] : [];
  }));
}
