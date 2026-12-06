import type { SessionManager } from "./SessionManager";

type PullRequestFields = {
  pullRequestUrl?: unknown; pullRequestApprovalUrl?: unknown;
  prompt?: unknown; promptIfPassed?: unknown; promptIfFailed?: unknown;
};

/**
 * The pull request half of a snooze request from the control API or MCP: snooze until the pull request's checks
 * finish or it is approved, then send the matching wake prompt. `time` holds the request's time fields, which can't
 * be combined with a pull request. Returns null when the request names no pull request, so the caller snoozes until
 * a time instead.
 */
export async function snoozeUntilPullRequest(
  sessions: SessionManager,
  sessionId: string,
  { pullRequestUrl, pullRequestApprovalUrl, prompt, promptIfPassed, promptIfFailed }: PullRequestFields,
  time: Record<string, unknown>,
): Promise<{ pinned: boolean } | null> {
  const useApproval = pullRequestApprovalUrl !== undefined;
  if (pullRequestUrl === undefined && !useApproval) return null;
  if (Object.values(time).some((value) => value !== undefined) || (useApproval && pullRequestUrl !== undefined)) {
    throw new Error(`Give exactly one of ${[...Object.keys(time), "pullRequestUrl"].join(", ")}, or pullRequestApprovalUrl.`);
  }
  await sessions.snoozes.snoozeForPullRequest(
    sessionId, useApproval ? pullRequestApprovalUrl : pullRequestUrl, useApproval ? "approval" : "checks",
    { prompt, ifPassed: promptIfPassed, ifFailed: promptIfFailed },
  );
  // A pull request that has already finished wakes the session at once.
  return { pinned: sessions.list().pinned.some((session) => session.id === sessionId) };
}
