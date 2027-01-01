import type { CatalogRoute } from "./CatalogRoute";

/** GET / catalog entries for the Home session. */
export function homeRoutesCatalog(b: string): CatalogRoute[] {
  return [
    {
      method: "GET",
      path: "/home",
      auth: true,
      summary: "Get the Home session, starting it in the background if needed; fails when Home is off or its folder is missing",
      response: "SessionPayload",
      example: `curl -s -H "Authorization: Bearer $TOKEN" ${b}/home`,
    },
    {
      method: "POST",
      path: "/home/fresh",
      auth: true,
      summary: "Start Fresh: close the Home chat, which Find in History keeps, and start an empty one; 409 while Home is working, unless stop is true",
      body: { stop: "optional boolean — true stops the turn Home is working on" },
      response: "SessionPayload — the new Home session, with a new id",
      example: `curl -s -X POST -H "Authorization: Bearer $TOKEN" ${b}/home/fresh`,
    },
  ];
}
