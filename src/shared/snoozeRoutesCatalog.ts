import type { CatalogRoute } from "./CatalogRoute";

export function snoozeRoutesCatalog(b: string): CatalogRoute[] {
  return [
    {
      method: "GET",
      path: "/sessions/:id/snooze",
      auth: true,
      summary: "List the session's GitHub PR links, including manually added URLs and excluding removed ones",
      response: "string[] — GitHub pull request URLs",
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>/snooze`,
    },
    {
      method: "POST",
      path: "/sessions/:id/pull-requests",
      auth: true,
      summary: "Add a GitHub PR link to the session and its snooze suggestions",
      body: { url: "string — GitHub pull request URL" },
      response: { ok: "true", pullRequestUrls: "string[] — current session PR URLs" },
      example:
        `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"url":"https://github.com/owner/repo/pull/123"}' ${b}/sessions/<id>/pull-requests`,
    },
    {
      method: "DELETE",
      path: "/sessions/:id/pull-requests",
      auth: true,
      summary: "Remove a GitHub PR link from the session and its snooze suggestions",
      body: { url: "string — GitHub pull request URL" },
      response: { ok: "true" },
      example:
        `curl -s -X DELETE -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"url":"https://github.com/owner/repo/pull/123"}' ${b}/sessions/<id>/pull-requests`,
    },
    {
      method: "POST",
      path: "/sessions/:id/snooze",
      auth: true,
      summary: "Add a snooze to a pinned or unpinned session: until a time, until GitHub checks finish, until a PR is approved, until a PR is merged or closed, until the combined commit status on a PR's merge commit leaves pending, or until another session finishes. A session can have any number. Each sends its prompt, if given, when it ends; the session stays in Snoozed until the last one ends, then Birdsong pins it. Home stays pinned. Give exactly one trigger; the same time, the same PR and condition, or the same session replaces that snooze's prompt. Pinning cancels every snooze, including on Home.",
      body: {
        at: "optional string — future ISO 8601 date and time (desktop local time if no offset)",
        inMinutes: "optional number — minutes from now",
        pullRequestUrl: "optional string — GitHub pull request URL to watch for finished checks",
        pullRequestApprovalUrl: "optional string — GitHub pull request URL to watch for approval",
        pullRequestMergeUrl: "optional string — GitHub pull request URL to watch until it is merged or closed",
        pullRequestCommitStatusUrl: "optional string — GitHub pull request URL; waits until the combined commit status on its merge commit leaves pending",
        afterSessionId: "optional string — another session's id; ends when it finishes its running and queued turns, at once if it is idle",
        rememberPullRequest: "optional boolean — remember a pasted PR URL in the session (default true)",
        prompt: "optional string — queues behind any running turn at the chosen time, on approval, when checks pass or fail, when the PR merges or closes, when its merge commit's status succeeds or fails, or when the other session finishes (not if it is closed)",
      },
      response: {
        sessionId: "string",
        snoozeId: "string",
        pending: "boolean — false when the PR or session had already finished, which ended the snooze at once",
        pinned: "boolean",
        snoozes: "the session's pending snoozes, as in the session's snoozes field",
        ok: "true",
      },
      example:
        `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"at":"2026-12-04T15:00:00-08:00"}' ${b}/sessions/<id>/snooze`,
    },
    {
      method: "DELETE",
      path: "/sessions/:id/snooze/:snoozeId",
      auth: true,
      summary: "Cancel one pending snooze without sending its prompt. Cancelling the last one pins the session.",
      response: { sessionId: "string", pinned: "boolean", snoozes: "the session's pending snoozes", ok: "true" },
      example: `curl -s -X DELETE -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>/snooze/<snoozeId>`,
    },
  ];
}
