import type { CatalogRoute } from "./CatalogRoute";
import { AGENT_KINDS } from "./agentKind";

/** GET / catalog entries for managing and interacting with sessions. */
export function sessionRoutesCatalog(b: string): CatalogRoute[] {
  return [
    {
      method: "POST",
      path: "/sessions",
      auth: true,
      summary: "Create a session",
      body: {
        agent: AGENT_KINDS.join(" | "),
        cwd: "absolute workspace path",
        title: "optional string",
        prompt: "optional string — sent as the first prompt once the session starts",
        shell: "optional string — run on the Mac in cwd once the session starts, like `!` in the composer; without the leading !",
        autoTitle: "optional boolean — replace the title with the agent's generated one",
        plan: "optional boolean — set Plan mode before the first prompt",
        pin: "optional boolean — pin the session at the top of the rail",
        createFolder: "optional boolean — create cwd if it doesn't exist; otherwise a missing cwd is a 409",
      },
      response: "Session",
      example:
        `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"agent":"grok","cwd":"/path","title":"A"}' ${b}/sessions`,
    },
    {
      method: "GET",
      path: "/sessions/:id",
      auth: true,
      summary: "Get one session (check a child's status without listing all sessions)",
      response: "Session",
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>`,
    },
    {
      method: "POST",
      path: "/sessions/:id/prompt",
      auth: true,
      summary: "Enqueue a prompt; returns { turnId } immediately (does not wait for the turn)",
      body: { text: "prompt string", draftRevision: "optional number — clear this draft revision on acceptance" },
      response: {
        sessionId: "string",
        turnId: "string — TranscriptTurn.id (the in-flight turn when the prompt steers into it)",
        ok: "true",
      },
      example:
        `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"text":"hello"}' ${b}/sessions/<id>/prompt`,
    },
    {
      method: "POST",
      path: "/sessions/:id/shell",
      auth: true,
      summary: "Run a shell command on the Mac in the session's folder as its own turn, like `!` in the composer; the agent sees it with its next prompt",
      body: {
        command: "shell command string, without the leading !",
        draftRevision: "optional number — clear this draft revision on acceptance",
      },
      response: { sessionId: "string", turnId: "string — the command's TranscriptTurn.id", ok: "true" },
      example:
        `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"command":"git status"}' ${b}/sessions/<id>/shell`,
    },
    {
      method: "POST",
      path: "/sessions/:id/continue",
      auth: true,
      summary: "Continue with: the session carries on with another agent. The old agent stops; the transcript gets a " +
        "\"Continued with\" turn, and the next prompt brings the new agent a brief of the work so far",
      body: { agent: AGENT_KINDS.join(" | ") },
      response: "Session — the same session, now with the new agent; status is \"error\" when it can't start",
      example:
        `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"agent":"codex"}' ${b}/sessions/<id>/continue`,
    },
    {
      method: "POST",
      path: "/sessions/:id/fork",
      auth: true,
      summary: "Fork the session: a new rail entry with the same agent, folders and history, pinned if the source is",
      response: "Session — the fork; status is \"error\" when the agent can't fork",
      example: `curl -s -X POST -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>/fork`,
    },
    {
      method: "POST",
      path: "/sessions/:id/rename",
      auth: true,
      summary: "Rename a session",
      body: { title: "new title string" },
      response: { sessionId: "string", title: "string", ok: "true" },
      example:
        `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"title":"My session"}' ${b}/sessions/<id>/rename`,
    },
    {
      method: "GET",
      path: "/sessions/:id/config",
      auth: true,
      summary: "Model, effort and per-model setting choices (connects the session's agent if needed)",
      response: "ConfigPickers",
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>/config`,
    },
    {
      method: "POST",
      path: "/sessions/:id/config",
      auth: true,
      summary: "Pick a model, effort or per-model setting; a new model can change the efforts on offer",
      body: { configId: "ConfigOption.id", value: "one of that option's choice values" },
      response: "ConfigPickers — the updated choices",
      example:
        `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"configId":"model","value":"<value>"}' ${b}/sessions/<id>/config`,
    },
    {
      method: "POST",
      path: "/sessions/:id/plan-mode",
      auth: true,
      summary: "Enter Plan mode or restore the session's previous mode",
      body: { active: "boolean" },
      response: { ok: "true" },
      example:
        `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"active":true}' ${b}/sessions/<id>/plan-mode`,
    },
    {
      method: "POST",
      path: "/sessions/:id/build-plan",
      auth: true,
      summary: "Build the current plan by its proposal event id",
      body: { eventId: "string — RemoteTurn.plan.eventId or the plan's assistant event id" },
      response: { ok: "true" },
      example:
        `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"eventId":"<event-id>"}' ${b}/sessions/<id>/build-plan`,
    },
    {
      method: "POST",
      path: "/sessions/:id/pin",
      auth: true,
      summary: "Pin a session to the top of the rail",
      response: { sessionId: "string", pinned: "true", ok: "true" },
      example: `curl -s -X POST -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>/pin`,
    },
    {
      method: "POST",
      path: "/sessions/:id/unpin",
      auth: true,
      summary: "Unpin a session",
      response: { sessionId: "string", pinned: "false", ok: "true" },
      example: `curl -s -X POST -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>/unpin`,
    },
    {
      method: "GET",
      path: "/sessions/:id/snooze",
      auth: true,
      summary: "List distinct GitHub PR URLs mentioned in the session, newest mentions first",
      response: "string[] — GitHub pull request URLs",
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>/snooze`,
    },
    {
      method: "POST",
      path: "/sessions/:id/snooze",
      auth: true,
      summary: "Add a snooze to a pinned or unpinned session: until a time, until GitHub checks finish, or until a PR is approved. A session can have any number. Each sends its prompt, if given, when it ends; the session stays in Snoozed until the last one ends, then Birdsong pins it. Home stays pinned. Give exactly one trigger; the same time, or the same PR and condition, replaces that snooze's prompts. Pinning cancels every snooze, including on Home.",
      body: {
        at: "optional string — future ISO 8601 date and time (desktop local time if no offset)",
        inMinutes: "optional number — minutes from now",
        pullRequestUrl: "optional string — GitHub pull request URL to watch for finished checks",
        pullRequestApprovalUrl: "optional string — GitHub pull request URL to watch for approval",
        prompt: "optional string — queues behind any running turn at the chosen time, on approval, or when checks pass or fail",
        promptIfPassed: "optional legacy string — with pullRequestUrl and no prompt: sent if the checks pass",
        promptIfFailed: "optional legacy string — with pullRequestUrl and no prompt: sent if the checks fail",
      },
      response: {
        sessionId: "string",
        snoozeId: "string",
        pending: "boolean — false when the PR had already finished, which ended the snooze at once",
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
    {
      method: "POST",
      path: "/sessions/:id/read",
      auth: true,
      summary: "Clear a session's unread dot, as opening it does",
      response: { sessionId: "string", unread: "false", ok: "true" },
      example: `curl -s -X POST -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>/read`,
    },
    {
      method: "POST",
      path: "/sessions/:id/unread",
      auth: true,
      summary: "Show a session's unread dot again",
      response: { sessionId: "string", unread: "true", ok: "true" },
      example: `curl -s -X POST -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>/unread`,
    },
    {
      method: "POST",
      path: "/sessions/:id/cancel",
      auth: true,
      summary: "Stop, as the Stop button does: ends running shell commands first, else the running prompt",
      response: { sessionId: "string", ok: "true" },
      example: `curl -s -X POST -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>/cancel`,
    },
    {
      method: "POST",
      path: "/sessions/:id/close",
      auth: true,
      summary: "Close the session (keeps history; does not delete)",
      response: { sessionId: "string", ok: "true" },
      example: `curl -s -X POST -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>/close`,
    },
    {
      method: "GET",
      path: "/sessions/find",
      auth: true,
      summary: "Stream Find in History hits across all sessions on disk (SSE: findProgress, findChunk, findDone)",
      query: {
        q: "search text",
        id: "optional search id for POST /sessions/find/stop",
      },
      response: "text/event-stream — findProgress { scanned, total, matchCount }, findChunk { added: FindInSessionsHit[] }, findDone { stopped }",
      example: `curl -sN -H "Authorization: Bearer $TOKEN" "${b}/sessions/find?q=hello"`,
    },
    {
      method: "POST",
      path: "/sessions/find/stop",
      auth: true,
      summary: "Stop an in-flight GET /sessions/find stream early so partial hits flush immediately",
      body: { id: "search id passed to GET /sessions/find" },
      response: { ok: "true" },
      example: `curl -s -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{"id":"1"}' ${b}/sessions/find/stop`,
    },
    {
      method: "POST",
      path: "/sessions/:id/reopen",
      auth: true,
      summary: "Reopen an archived on-disk session onto the rail without changing focus on the Mac",
      response: "Session",
      example: `curl -s -X POST -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>/reopen`,
    },
    {
      method: "GET",
      path: "/sessions/:id/transcript",
      auth: true,
      summary: "Get the session transcript",
      query: {
        last: "optional — return only the newest N turns (e.g. last=1)",
        format: "optional remote — use the compact RemoteTurn shape",
      },
      response: { sessionId: "string", turns: "TranscriptTurn[] or RemoteTurn[] — oldest first" },
      example: `curl -s -H "Authorization: Bearer $TOKEN" "${b}/sessions/<id>/transcript?last=1"`,
    },
    {
      method: "GET",
      path: "/sessions/:id/bookmarks",
      auth: true,
      summary: "Read this session's message bookmarks",
      response: "SessionBookmarkSnapshot",
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>/bookmarks`,
    },
    {
      method: "PUT",
      path: "/sessions/:id/bookmarks",
      auth: true,
      summary: "Save or remove an exact message bookmark and broadcast the new snapshot on the session event stream",
      body: { turnId: "string", eventId: "string", saved: "boolean" },
      response: "SessionBookmarkSnapshot",
      example: `curl -s -X PUT -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"turnId":"TURN_ID","eventId":"EVENT_ID","saved":true}' ${b}/sessions/<id>/bookmarks`,
    },
    {
      method: "PUT",
      path: "/sessions/:id/draft",
      auth: true,
      summary: "Replace the composer draft; the session event stream sends a draft event",
      body: { text: "string — use an empty string to clear" },
      response: "ComposerDraft",
      example: `curl -s -X PUT -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"text":"My draft"}' ${b}/sessions/<id>/draft`,
    },
  ];
}
