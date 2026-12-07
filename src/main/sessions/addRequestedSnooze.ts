import type { SessionManager } from "./SessionManager";

type SnoozeFields = {
  at?: unknown; inMinutes?: unknown; pullRequestUrl?: unknown; pullRequestApprovalUrl?: unknown;
  rememberPullRequest?: unknown;
  prompt?: unknown; promptIfPassed?: unknown; promptIfFailed?: unknown;
};

/**
 * Adds the snooze a control API or MCP request names: exactly one of `at`, `inMinutes`, `pullRequestUrl` (checks
 * finish) or `pullRequestApprovalUrl`, with its wake prompts. `pending` is false when a pull request had already
 * finished, which ends the snooze at once.
 */
export async function addRequestedSnooze(sessions: SessionManager, sessionId: string, fields: SnoozeFields) {
  const { at, inMinutes, pullRequestUrl, pullRequestApprovalUrl, rememberPullRequest, prompt, promptIfPassed, promptIfFailed } = fields;
  if ([at, inMinutes, pullRequestUrl, pullRequestApprovalUrl].filter((value) => value !== undefined).length !== 1) {
    throw new Error("Give exactly one of at, inMinutes, pullRequestUrl, or pullRequestApprovalUrl.");
  }
  if (inMinutes !== undefined && typeof inMinutes !== "number") throw new Error("inMinutes must be a number");
  if (rememberPullRequest !== undefined && typeof rememberPullRequest !== "boolean") {
    throw new Error("rememberPullRequest must be a boolean");
  }
  const prompts = { prompt, ifPassed: promptIfPassed, ifFailed: promptIfFailed };
  const pullRequest = pullRequestApprovalUrl ?? pullRequestUrl;
  const snooze = pullRequest === undefined
    ? await sessions.snoozes.snooze(sessionId, at, inMinutes, prompts)
    : await sessions.snoozes.snoozeForPullRequest(
      sessionId, pullRequest, pullRequestApprovalUrl === undefined ? "checks" : "approval", prompts, rememberPullRequest,
    );
  const snoozes = sessions.getSession(sessionId)?.snoozes ?? [];
  return {
    snoozeId: snooze.id,
    pending: snoozes.some(({ id }) => id === snooze.id),
    pinned: sessions.list().pinned.some((session) => session.id === sessionId),
    snoozes,
  };
}
