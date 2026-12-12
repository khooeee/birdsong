import type { CatalogRoute } from "./CatalogRoute";

export function snoozeRoutesCatalog(b: string): CatalogRoute[] {
  return [
    {
      method: "GET",
      path: "/snooze-types",
      auth: true,
      summary: "Enabled snooze types in preference order. Also sent on /events as snoozeTypes on connect and after edits.",
      response: "Array of { type, kind, key, label, description, inputs, workflow } with input descriptions and workflow support",
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/snooze-types`,
    },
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
      summary: "Snooze a pinned or unpinned session until a time, a GitHub condition, another session finishes, or a named group is woken. Give exactly one trigger. Snoozing again replaces the current snooze and drops its prompt unsent. When the snooze ends, Birdsong pins the session. Automatic triggers can also send a prompt. Home stays pinned. Pinning cancels the snooze, including on Home.",
      body: {
        type: "string — enabled type from GET /snooze-types. Omit type and inputs only for legacy requests below",
        inputs: "object — inputs for the type, e.g. { url } for github.approval or { inMinutes } for time",
        at: "optional string — future ISO 8601 date and time (desktop local time if no offset)",
        inMinutes: "optional number — minutes from now",
        pullRequestUrl: "optional string — GitHub pull request URL to watch for finished checks",
        pullRequestApprovalUrl: "optional string — GitHub pull request URL to watch for approval",
        pullRequestMergeUrl: "optional string — GitHub pull request URL to watch until it is merged or closed",
        pullRequestCommitStatusUrl: "optional string — GitHub pull request URL; waits until the combined commit status on its merge commit leaves pending",
        afterSessionId: "optional string — another session's id; ends when it finishes its running and queued turns, at once if it is idle",
        group: "optional string — group name; the snooze waits for an explicit group wake",
        rememberPullRequest: "optional boolean — remember a pasted PR URL in the session (default true)",
        prompt: "optional string — for automatic triggers, queues behind any running turn when the snooze ends (not if a watched session is closed)",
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
        `-d '{"type":"time","inputs":{"inMinutes":30}}' ${b}/sessions/<id>/snooze`,
    },
    {
      method: "POST",
      path: "/snooze-groups/wake",
      auth: true,
      summary: "Wake and pin every session in a named snooze group.",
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
