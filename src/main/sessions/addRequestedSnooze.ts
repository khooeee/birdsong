import type { PullRequestSnooze } from "../../shared/pullRequestSnooze";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import type { SessionManager } from "./SessionManager";

type SnoozeFields = {
  at?: unknown; inMinutes?: unknown; afterSessionId?: unknown; group?: unknown;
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
 * Sets the snooze a control API or MCP request names, replacing any the session has: exactly one of `at`,
 * `inMinutes`, `pullRequestUrl` (checks finish), `pullRequestApprovalUrl`, `pullRequestMergeUrl` (merged or closed),
 * `pullRequestCommitStatusUrl` (combined commit status on the merge commit), `afterSessionId` (that session
 * finishes), or `group` (manual wake). The automatic triggers take an optional prompt. `pending` is false when the
 * pull request or session had already finished, which ends the snooze at once.
 */
export async function addRequestedSnooze(sessions: SessionManager, sessionId: string, fields: SnoozeFields) {
  const { at, inMinutes, pullRequestUrl, pullRequestApprovalUrl, pullRequestMergeUrl, pullRequestCommitStatusUrl, afterSessionId } = fields;
  const { group, rememberPullRequest, prompt } = fields;
  const triggers = [
    at, inMinutes, pullRequestUrl, pullRequestApprovalUrl, pullRequestMergeUrl, pullRequestCommitStatusUrl, afterSessionId, group,
  ];
  if (triggers.filter((value) => value !== undefined).length !== 1) {
    throw new Error(
      "Give exactly one of at, inMinutes, pullRequestUrl, pullRequestApprovalUrl, pullRequestMergeUrl, pullRequestCommitStatusUrl, afterSessionId, or group.",
    );
  }
  if (inMinutes !== undefined && typeof inMinutes !== "number") throw new Error("inMinutes must be a number");
  if (rememberPullRequest !== undefined && typeof rememberPullRequest !== "boolean") {
    throw new Error("rememberPullRequest must be a boolean");
  }
  const pullRequest = requestedPullRequest(fields);
  const snoozes = sessions.snoozes;
  let snooze: SessionSnooze;
  if (group !== undefined) snooze = await snoozes.snoozeInGroup(sessionId, group);
  else if (afterSessionId !== undefined) snooze = await snoozes.snoozeAfterSession(sessionId, afterSessionId, prompt);
  else if (pullRequest) {
    snooze = await snoozes.snoozeForPullRequest(sessionId, pullRequest.url, pullRequest.condition, prompt, rememberPullRequest);
  } else snooze = await snoozes.snooze(sessionId, at, inMinutes, prompt);
  return {
    snooze,
    pending: sessions.getSession(sessionId)?.snooze === snooze,
    pinned: sessions.list().pinned.some((session) => session.id === sessionId),
  };
}
