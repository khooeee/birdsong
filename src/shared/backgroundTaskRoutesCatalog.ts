import type { CatalogRoute } from "./CatalogRoute";

/** GET / catalog entries for the commands an agent left running. */
export function backgroundTaskRoutesCatalog(b: string): CatalogRoute[] {
  return [
    {
      method: "GET",
      path: "/sessions/:id/background-tasks/:taskId",
      auth: true,
      summary: "Read the end of a background task's output so far, as plain text",
      response: { output: "string" },
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>/background-tasks/<task-id>`,
    },
    {
      method: "POST",
      path: "/sessions/:id/background-tasks/:taskId/stop",
      auth: true,
      summary: "Ask the agent to stop a background task; only for tasks with canStop",
      response: { ok: "true" },
      example: `curl -s -X POST -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>/background-tasks/<task-id>/stop`,
    },
    {
      method: "DELETE",
      path: "/sessions/:id/background-tasks",
      auth: true,
      summary: "Clear every finished background task for a session; leaves running tasks alone",
      response: { ok: "true" },
      example: `curl -s -X DELETE -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>/background-tasks`,
    },
    {
      method: "DELETE",
      path: "/sessions/:id/background-tasks/:taskId",
      auth: true,
      summary: "Clear one finished background task; 409 while it is still running",
      response: { ok: "true" },
      example: `curl -s -X DELETE -H "Authorization: Bearer $TOKEN" ${b}/sessions/<id>/background-tasks/<task-id>`,
    },
  ];
}
