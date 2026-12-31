import { AGENT_KINDS } from "./agentKind";
import { agentHealthRoutesCatalog } from "./agentHealthRoutesCatalog";
import { fileRoutesCatalog } from "./fileRoutesCatalog";
import { homeRoutesCatalog } from "./homeRoutesCatalog";
import { sessionRoutesCatalog } from "./sessionRoutesCatalog";
import type { CatalogRoute } from "./CatalogRoute";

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
    ...homeRoutesCatalog(b),
    {
      method: "GET",
      path: "/agents",
      auth: true,
      summary: "Agents installed on this Mac, in the saved Settings → Agent order, which POST /sessions and /sessions/:id/continue can start",
      response: `string[] — some of ${AGENT_KINDS.join(" | ")}`,
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/agents`,
    },
    {
      method: "GET",
      path: "/agent-order",
      auth: true,
      summary: "Saved agent order from Settings → Agent, including agents that are not installed",
      response: `string[] — ${AGENT_KINDS.join(" | ")}`,
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/agent-order`,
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
      method: "POST",
      path: "/diagrams",
      auth: true,
      summary: "Draw Mermaid source as desktop shows it, for devices that can't; 422 when it has a mistake",
      body: {
        source: "string — the text inside a ```mermaid block",
        theme: '"light" | "dark" — in the colors picked in Settings',
        scale: "number — pixels per point, 1 to 16; very large diagrams come back smaller",
      },
      response: "{ png: string, width: number, height: number } — base64 PNG, and its size in points",
      example: `curl -s -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{"source":"flowchart LR\\n A --> B","theme":"dark","scale":2}' ${b}/diagrams`,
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
      path: "/mcp-servers",
      auth: true,
      summary: "MCP servers a new session can turn on or off, for POST /sessions mcpServersOff",
      response: {
        servers: "{ name, problem: string | null }[] — Birdsong's own server first, then Settings → MCP; problem says why sessions would leave it out even when on",
        off: "string[] — the listed servers the last new session left out; start New Session with these off",
      },
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/mcp-servers`,
    },
    {
      method: "GET",
      path: "/workflows",
      auth: true,
      summary: "Saved workflow names for POST /sessions, POST /sessions/:id/workflow/start and POST /crons",
      response: "string[]",
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/workflows`,
    },
    {
      method: "POST",
      path: "/sessions/:id/workflow/start",
      auth: true,
      summary: "Run a saved workflow in an open session. Its first step waits behind any running turn.",
      body: {
        name: "string — saved name from GET /workflows",
        input: "optional string — fills {{input}}",
      },
      response: { ok: "true" },
      example: `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"name":"<workflow>","input":"<input>"}' ${b}/sessions/<id>/workflow/start`,
    },
    {
      method: "POST",
      path: "/sessions/:id/workflow",
      auth: true,
      summary: "Control a workflow on its owning session. A stale action returns 409.",
      body: {
        action: "retry (waiting or paused), skip (when requiresApproval is false or absent), or stop (ends the workflow and lets the current turn finish)",
        actionId: "string — Session.workflow.actionId from the current step and status",
      },
      response: { ok: "true" },
      example: `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"action":"retry","actionId":"<action-id>"}' ${b}/sessions/<id>/workflow`,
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
        modelValue: "optional string — model choice value from POST /session-config; default is the agent's; ignored for home",
        effortValue: "optional string — thought_level choice value for that model; default is the agent's; ignored for home",
        speedValue: "optional string — speed choice value; default is the agent's; ignored for home, or when the model doesn't offer it",
        cron: "five-field schedule in local time, e.g. 0 9 * * 1-5",
        cwd: "absolute workspace path — required unless target is home",
        prompt: "string — required for prompt runs, optional input for workflows",
        workflow: "optional saved name from GET /workflows — new sessions only. Each run starts independently and requires the birdsong MCP server.",
        title: "optional string — the new session's title; may include YYYY-MM-DD, HH:MM or H:MM; ignored for home",
        enabled: "optional boolean — default false",
        pin: "optional boolean — pin each run's new session; default false",
      },
      response: "{ crons: Cron[], revision: string, errors: string[] } — the full list after adding",
      example:
        `curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"agent":"claude","cron":"0 9 * * 1-5","cwd":"/path","prompt":"Review"}' ${b}/crons`,
    },
    ...sessionRoutesCatalog(b),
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
