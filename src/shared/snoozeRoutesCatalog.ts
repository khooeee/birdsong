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
      summary: "Snooze a pinned or unpinned session until a time, a GitHub condition, another session finishes, or a named group is woken. Give exactly one trigger. Snoozing again replaces the current snooze and drops its prompt unsent. When the snooze ends, Birdsong pins the session and sends its prompt if given. Home stays pinned. Pinning cancels the snooze, including on Home.",
      body: {
        at: "optional string — future ISO 8601 date and time (desktop local time if no offset)",
        inMinutes: "optional number — minutes from now",
        pullRequestUrl: "optional string — GitHub pull request URL to watch for finished checks",
        pullRequestApprovalUrl: "optional string — GitHub pull request URL to watch for approval",
        pullRequestMergeUrl: "optional string — GitHub pull request URL to watch until it is merged or closed",
        pullRequestCommitStatusUrl: "optional string — GitHub pull request URL; waits until the combined commit status on its merge commit leaves pending",
        afterSessionId: "optional string — another session's id; ends when it finishes its running and queued turns, at once if it is idle",
        group: "optional string — group name; the snooze waits for an explicit group wake",
        rememberPullRequest: "optional boolean — remember a pasted PR URL in the session (default true)",
        prompt: "optional string — queues behind any running turn when the snooze ends, including on a group wake (not if a watched session is closed)",
      },
      response: {
        sessionId: "string",
        snooze: "the snooze, as in the session's snooze field",
        pending: "boolean — false when the PR or session had already finished, which ended the snooze at once",
        pinned: "boolean",
        ok: "true",
      },
      example:
        `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"at":"2026-12-04T15:00:00-08:00"}' ${b}/sessions/<id>/snooze`,
    },
    {
      method: "POST",
      path: "/snooze-groups/wake",
      auth: true,
      summary: "Pin every session in a named snooze group and send their saved wake prompts.",
      body: { group: "string — group name from the session list" },
      response: { ok: "true", sessionIds: "string[] — sessions woken, empty if the group has no members" },
      example:
        `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"group":"Review"}' ${b}/snooze-groups/wake`,
    },
    {
      method: "DELETE",
      path: "/sessions/:id/snooze",
      auth: true,
      summary: "Cancel the session's snooze without sending its prompt, and pin the session.",
      response: { sessionId: "string", pinned: "boolean", ok: "true" },
      example: `curl -s -X DELETE -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>/snooze`,
    },
  ];
}
