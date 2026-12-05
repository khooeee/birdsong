/** GET / catalog entries for checking and updating each agent's own CLI. */
export function agentHealthRoutesCatalog(b: string) {
  return [
    {
      method: "GET",
      path: "/agent-health/:agent",
      auth: true,
      summary: "Check the agent's own CLI now (no cache): install, version and sign-in, through the CLI's own commands",
      response: "AgentHealth — path is absent when the CLI is not installed",
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/agent-health/claude`,
    },
    {
      method: "POST",
      path: "/agent-health/:agent/update",
      auth: true,
      summary:
        "Update the agent's CLI through whatever installed it (Homebrew, npm, uv or its own updater), one update at a time. Answers when the update finishes, which can take minutes; 400 when Birdsong cannot update this install",
      response: "AgentUpdateResult",
      example: `curl -s -X POST -H "Authorization: Bearer $TOKEN" ${b}/agent-health/claude/update`,
    },
  ];
}
