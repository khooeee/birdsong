import { githubPullRequest } from "../../shared/githubPullRequest";
import type { ManagedSession } from "../sessions/ManagedSession";

export function readPullRequestEdits(value: unknown): ManagedSession["pullRequestEdits"] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  return Object.fromEntries(Object.entries(value).flatMap(([url, action]) => {
    const pr = githubPullRequest(url);
    return pr && (action === "added" || action === "removed") ? [[pr.url, action]] : [];
  }));
}
