import type { SessionManager } from "./SessionManager";

type SnoozeFields = {
  at?: unknown; inMinutes?: unknown; pullRequestUrl?: unknown; pullRequestApprovalUrl?: unknown; afterSessionId?: unknown;
  rememberPullRequest?: unknown;
  prompt?: unknown;
};

/**
 * Adds the snooze a control API or MCP request names: exactly one of `at`, `inMinutes`, `pullRequestUrl` (checks
 * finish), `pullRequestApprovalUrl` or `afterSessionId` (that session finishes), with its wake prompt. `pending` is
 * false when the pull request or session had already finished, which ends the snooze at once.
 */
export async function addRequestedSnooze(sessions: SessionManager, sessionId: string, fields: SnoozeFields) {
  const { at, inMinutes, pullRequestUrl, pullRequestApprovalUrl, afterSessionId, rememberPullRequest, prompt } = fields;
  const triggers = [at, inMinutes, pullRequestUrl, pullRequestApprovalUrl, afterSessionId];
  if (triggers.filter((value) => value !== undefined).length !== 1) {
    throw new Error("Give exactly one of at, inMinutes, pullRequestUrl, pullRequestApprovalUrl, or afterSessionId.");
  }
  if (inMinutes !== undefined && typeof inMinutes !== "number") throw new Error("inMinutes must be a number");
  if (rememberPullRequest !== undefined && typeof rememberPullRequest !== "boolean") {
    throw new Error("rememberPullRequest must be a boolean");
  }
  const pullRequest = pullRequestApprovalUrl ?? pullRequestUrl;
  const snooze = afterSessionId !== undefined
    ? await sessions.snoozes.snoozeAfterSession(sessionId, afterSessionId, prompt)
    : pullRequest === undefined
      ? await sessions.snoozes.snooze(sessionId, at, inMinutes, prompt)
      : await sessions.snoozes.snoozeForPullRequest(
        sessionId, pullRequest, pullRequestApprovalUrl === undefined ? "checks" : "approval", prompt, rememberPullRequest,
      );
  const snoozes = sessions.getSession(sessionId)?.snoozes ?? [];
  return {
    snoozeId: snooze.id,
    pending: snoozes.some(({ id }) => id === snooze.id),
    pinned: sessions.list().pinned.some((session) => session.id === sessionId),
    snoozes,
  };
}
