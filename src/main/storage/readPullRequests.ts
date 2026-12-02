import { isRecord } from "../../shared/isRecord";
import type { SessionPullRequest } from "../../shared/sessionPullRequest";

const STATES = new Set<unknown>(["open", "draft", "merged", "closed"]);
const CHECKS = new Set<unknown>(["pending", "passing", "failing"]);

/** Saved pull request links, dropping malformed entries; undefined when none are left. */
export function readPullRequests(value: unknown): SessionPullRequest[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const prs = value.flatMap((pr): SessionPullRequest[] => {
    if (!isRecord(pr) || typeof pr.url !== "string" || !/^https:\/\/github\.com\//.test(pr.url)) return [];
    if (!Number.isInteger(pr.number) || !STATES.has(pr.state)) return [];
    return [{
      url: pr.url,
      number: pr.number as number,
      state: pr.state as SessionPullRequest["state"],
      ...(CHECKS.has(pr.checks) ? { checks: pr.checks as SessionPullRequest["checks"] } : {}),
      ...(pr.fromTitle === true ? { fromTitle: true } : {}),
    }];
  });
  return prs.length > 0 ? prs : undefined;
}
