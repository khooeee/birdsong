import { AGENT_KINDS } from "./agentKind";
import { agentHealthRoutesCatalog } from "./agentHealthRoutesCatalog";
import { fileRoutesCatalog } from "./fileRoutesCatalog";

interface CatalogRoute {
  method: string;
  path: string;
  auth: boolean;
  summary: string;
  body?: Record<string, string>;
  query?: Record<string, string>;
  /** A named shape from `types`, or field → description. */
  response: string | Record<string, string>;
  example: string;
}

/** Single source for the GET / route catalog. */
export function controlRoutesCatalog(baseUrl: string): CatalogRoute[] {
  const b = baseUrl.replace(/\/$/, "");
  return [
    {
      method: "GET",
      path: "/",
      auth: false,
      summary: "JSON catalog of routes",
      response: "This catalog: { name, baseUrl, auth, errors, types, routes }",
      example: `curl -s ${b}/`,
    },
    {
      method: "GET",
      path: "/sessions",
      auth: true,
      summary: "List sessions and active session id (check status while children run)",
      response: {
        pinned: "Session[]",
        unpinned: "Session[]",
        activeTabId: "string | null — focused session id",
      },
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/sessions`,
    },
    {
      method: "GET",
      path: "/agents",
      auth: true,
      summary: "Agents installed on this Mac, which POST /sessions and /sessions/:id/continue can start",
      response: `string[] — some of ${AGENT_KINDS.join(" | ")}`,
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/agents`,
    },
    {
      method: "GET",
      path: "/agents/planning",
      auth: true,
      summary: "Installed agents that can start in Plan mode",
      response: "string[] — agent names",
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/agents/planning`,
    },
    {
      method: "GET",
      path: "/usage",
      auth: true,
      summary: "Installed agents with usage to show, in display order; read each with GET /usage/:agent",
      response: "UsageAgent[]",
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/usage`,
    },
    {
      method: "GET",
      path: "/usage/:agent",
      auth: true,
      summary: "Run the agent's own usage command now (no cache); agents whose usage is on their website return a page link",
      response: "AgentUsage — a failed read is still 200, with error set",
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/usage/claude`,
    },
    {
      method: "POST",
      path: "/usage/codex/reset-credits/:creditId",
      auth: true,
      summary: "Spend one earned Codex limit reset from AgentUsage.resetCredits; re-read GET /usage/codex afterwards. Spends at most one credit per request",
      response: `{ outcome: "reset" | "nothingToReset" | "noCredit" | "alreadyRedeemed" } — only "reset" spends a credit`,
      example: `curl -s -X POST -H "Authorization: Bearer $TOKEN" ${b}/usage/codex/reset-credits/CREDIT_ID`,
    },
    ...agentHealthRoutesCatalog(b),
    {
      method: "GET",
      path: "/images/:name",
      auth: true,
      summary: "Raw bytes of a saved transcript image; `name` comes from transcript image lists (e.g. TranscriptItem.images, RemoteTurn.imageNames, RemoteTurnItem.imageNames). Content-Type is the image type; 404 if unknown",
      response: "image/png | image/jpeg | image/gif | image/webp bytes",
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/images/NAME -o image`,
    },
    {
      method: "GET",
      path: "/recent-folders",
      auth: true,
      summary: "Session Folders to suggest for POST /sessions: recent picks first, then rail sessions' folders",
      response: "string[] — absolute paths, most recent first, at most 10",
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/recent-folders`,
    },
    {
      method: "GET",
      path: "/crons",
      auth: true,
      summary: "List crons from crons.json, with a revision for POST /crons and any file errors",
      response: { crons: "Cron[]", revision: "string", errors: "string[]" },
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/crons`,
    },
    {
      method: "POST",
      path: "/crons",
      auth: true,
      summary: "Add one cron; edit, enable or delete existing ones in Birdsong's Settings on the Mac",
      body: {
        target: "optional new | home — new (default) starts a session; home sends the prompt to the Home chat",
        agent: `${AGENT_KINDS.join(" | ")} — required unless target is home`,
        cron: "five-field schedule in local time, e.g. 0 9 * * 1-5",
        cwd: "absolute workspace path — required unless target is home",
        prompt: "the prompt each run sends",
        title: "optional string — the new session's title; may include YYYY-MM-DD, HH:MM or H:MM; ignored for home",
        enabled: "optional boolean — default false",
        pin: "optional boolean — pin each run's new session; default false",
      },
      response: "{ crons: Cron[], revision: string, errors: string[] } — the full list after adding",
      example:
        `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"agent":"claude","cron":"0 9 * * 1-5","cwd":"/path","prompt":"Review"}' ${b}/crons`,
    },
    {
      method: "GET",
      path: "/reminders",
      auth: true,
      summary: "List reminders: pending soonest first, triggered newest first, plus any reminders.json errors",
      response: { reminders: "Reminder[]", done: "Reminder[]", errors: "string[]" },
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/reminders`,
    },
    {
      method: "POST",
      path: "/reminders",
      auth: true,
      summary: "Add one reminder due at an ISO 8601 time in the future; edit or cancel it in Birdsong's Settings on the Mac",
      body: { message: "string", dueAt: "ISO 8601 time, e.g. 2026-11-13T15:00:00-08:00" },
      response: "Reminder — the one added",
      example:
        `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"message":"Call Sam","dueAt":"2026-11-13T15:00:00-08:00"}' ${b}/reminders`,
    },
    {
      method: "DELETE",
      path: "/reminders/:id",
      auth: true,
      summary: "Delete a reminder that already fired; 404 when no triggered reminder has that id",
      response: "Reminder — the one deleted",
      example: `curl -s -X DELETE -H "Authorization: Bearer $TOKEN" ${b}/reminders/<id>`,
    },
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
        `-d '{"agent":"cursor","cwd":"/path","title":"A"}' ${b}/sessions`,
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
      body: { text: "prompt string" },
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
      body: { command: "shell command string, without the leading !" },
      response: { sessionId: "string", turnId: "string — the command's TranscriptTurn.id", ok: "true" },
      example:
        `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"command":"git status"}' ${b}/sessions/<id>/shell`,
    },
    {
      method: "POST",
      path: "/sessions/:id/continue",
      auth: true,
      summary: "Hand the session's work to another agent: a new session in its folders, prompted to read its transcript and carry on",
      body: {
        agent: AGENT_KINDS.join(" | "),
        pin: "optional boolean — pin the new session at the top of the rail",
      },
      response: "Session — the new session",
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
      method: "POST",
      path: "/sessions/:id/snooze",
      auth: true,
      summary: "Unpin a pinned session until the chosen time, or change an existing snooze. Pinning manually ends the snooze.",
      body: { at: "string — future ISO 8601 date and time (desktop local time if no offset)" },
      response: { sessionId: "string", pinned: "false", snoozedUntil: "number — epoch ms", ok: "true" },
      example:
        `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"at":"2026-12-04T15:00:00-08:00"}' ${b}/sessions/<id>/snooze`,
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
      query: { last: "optional — return only the newest N turns (e.g. last=1)" },
      response: { sessionId: "string", turns: "TranscriptTurn[] — oldest first" },
      example: `curl -s -H "Authorization: Bearer $TOKEN" "${b}/sessions/<id>/transcript?last=1"`,
    },
    ...fileRoutesCatalog(b),
    {
      method: "GET",
      path: "/sessions/:id/diff",
      auth: true,
      summary: "List changed files in the Git worktrees for the session's working folders",
      query: { scope: "all (default) | staged | unstaged" },
      response: "{ repositories: { root, branch, files: GitDiffFile[] }[], errors: string[] }",
      example: `curl -s -H "Authorization: Bearer $TOKEN" "${b}/sessions/<id>/diff?scope=staged"`,
    },
    {
      method: "GET",
      path: "/sessions/:id/diff/patch",
      auth: true,
      summary: "Read the unified patch for a file in a listed worktree",
      query: {
        scope: "all (default) | staged | unstaged",
        root: "absolute worktree root returned by /diff",
        path: "repository-relative path returned by /diff",
        oldPath: "optional previous path for a rename or copy",
        fullContext: "true to expand unchanged lines, false by default",
      },
      response: "{ hunks: { heading, lines: { kind, text, oldLine?, newLine? }[] }[], note?: string }",
      example: `curl -s -H "Authorization: Bearer $TOKEN" "${b}/sessions/<id>/diff/patch?root=/abs/repo&path=README.md"`,
    },
  ];
}
