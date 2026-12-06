import type { CatalogRoute } from "./CatalogRoute";

/** GET / catalog entries for checking and updating each agent's own CLI. */
export function agentHealthRoutesCatalog(b: string): CatalogRoute[] {
  return [
    {
      method: "GET",
      path: "/agent-health/:agent",
      auth: true,
      summary: "Check the agent's install, installed and latest versions, and CLI sign-in status",
      response: "AgentHealth — path is absent when the CLI is not installed",
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/agent-health/claude`,
    },
    {
      method: "POST",
      path: "/agent-health/:agent/update",
      auth: true,
      summary:
        "Update the agent's CLI through whatever installed it (Homebrew, npm, uv or its own updater), one update at a time. Answers when the update finishes, which can take minutes; ok is false when it failed or Birdsong cannot update this install",
      query: { wait: "optional — false answers 202 with AgentUpdates at once; the result arrives on GET /agent-health/events" },
      response: "AgentUpdateResult, or AgentUpdates with wait=false",
      example: `curl -s -X POST -H "Authorization: Bearer $TOKEN" ${b}/agent-health/claude/update`,
    },
    {
      method: "GET",
      path: "/agent-health/events",
      auth: true,
      summary: "Follow agent CLI updates started from any device (SSE: agentUpdates now, then on every start and finish)",
      response: "text/event-stream — agentUpdates AgentUpdates",
      example: `curl -sN -H "Authorization: Bearer $TOKEN" ${b}/agent-health/events`,
    },
  ];
}
