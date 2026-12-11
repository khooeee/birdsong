import type { PullRequestSnooze } from "../../shared/pullRequestSnooze";
import type { SessionManager } from "./SessionManager";

type SnoozeFields = {
  at?: unknown; inMinutes?: unknown; afterSessionId?: unknown;
  pullRequestUrl?: unknown; pullRequestApprovalUrl?: unknown; pullRequestMergeUrl?: unknown; pullRequestCommitStatusUrl?: unknown;
  rememberPullRequest?: unknown;
  prompt?: unknown;
};

type RequestedPullRequest = { url: unknown; condition: PullRequestSnooze["condition"] };

/** Which PR field was given, and the condition it waits for. */
function requestedPullRequest(fields: SnoozeFields): RequestedPullRequest | undefined {
  if (fields.pullRequestApprovalUrl !== undefined) return { url: fields.pullRequestApprovalUrl, condition: "approval" };
  if (fields.pullRequestMergeUrl !== undefined) return { url: fields.pullRequestMergeUrl, condition: "merge" };
  if (fields.pullRequestCommitStatusUrl !== undefined) return { url: fields.pullRequestCommitStatusUrl, condition: "commitStatus" };
  if (fields.pullRequestUrl !== undefined) return { url: fields.pullRequestUrl, condition: "checks" };
  return undefined;
}

/**
 * Adds the snooze a control API or MCP request names: exactly one of `at`, `inMinutes`, `pullRequestUrl` (checks
 * finish), `pullRequestApprovalUrl`, `pullRequestMergeUrl` (merged or closed), `pullRequestCommitStatusUrl`
 * (combined commit status on the merge commit) or `afterSessionId` (that session
 * finishes), with its wake prompt. `pending` is false when the pull request or session had already finished, which
 * ends the snooze at once.
 */
export async function addRequestedSnooze(sessions: SessionManager, sessionId: string, fields: SnoozeFields) {
  const { at, inMinutes, pullRequestUrl, pullRequestApprovalUrl, pullRequestMergeUrl, pullRequestCommitStatusUrl, afterSessionId } = fields;
  const { rememberPullRequest, prompt } = fields;
  const triggers = [at, inMinutes, pullRequestUrl, pullRequestApprovalUrl, pullRequestMergeUrl, pullRequestCommitStatusUrl, afterSessionId];
  if (triggers.filter((value) => value !== undefined).length !== 1) {
    throw new Error(
      "Give exactly one of at, inMinutes, pullRequestUrl, pullRequestApprovalUrl, pullRequestMergeUrl, pullRequestCommitStatusUrl, or afterSessionId.",
    );
  }
  if (inMinutes !== undefined && typeof inMinutes !== "number") throw new Error("inMinutes must be a number");
  if (rememberPullRequest !== undefined && typeof rememberPullRequest !== "boolean") {
    throw new Error("rememberPullRequest must be a boolean");
  }
  const pullRequest = requestedPullRequest(fields);
  const snooze = afterSessionId !== undefined
    ? await sessions.snoozes.snoozeAfterSession(sessionId, afterSessionId, prompt)
    : pullRequest === undefined
      ? await sessions.snoozes.snooze(sessionId, at, inMinutes, prompt)
      : await sessions.snoozes.snoozeForPullRequest(
        sessionId, pullRequest.url, pullRequest.condition, prompt, rememberPullRequest,
      );
  const snoozes = sessions.getSession(sessionId)?.snoozes ?? [];
  return {
    snoozeId: snooze.id,
    pending: snoozes.some(({ id }) => id === snooze.id),
    pinned: sessions.list().pinned.some((session) => session.id === sessionId),
    snoozes,
  };
}
