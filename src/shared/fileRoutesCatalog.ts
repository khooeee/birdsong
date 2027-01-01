import type { CatalogRoute } from "./CatalogRoute";

/** GET / catalog entries for the file routes: the mobile apps' file explorer and the `birdsong` command. */
export function fileRoutesCatalog(b: string): CatalogRoute[] {
  return [
    {
      method: "GET",
      path: "/sessions/:id/files",
      auth: true,
      summary: "List one folder inside the session's working folders: folders first, then files",
      query: { path: "absolute folder path, a working folder or inside one" },
      response: "{ entries: { name, kind: file | dir }[] } | { error: string, missing?: boolean }",
      example: `curl -s -H "Authorization: Bearer $TOKEN" "${b}/sessions/<id>/files?path=/abs/folder"`,
    },
    {
      method: "GET",
      path: "/sessions/:id/file",
      auth: true,
      summary: "Read a file inside the session's working folders",
      query: { path: "absolute file path" },
      response:
        "{ kind: text, text, mtimeMs } | { kind: image, dataUrl, mtimeMs } | { kind: binary | tooLarge, size } | { kind: missing }",
      example: `curl -s -H "Authorization: Bearer $TOKEN" "${b}/sessions/<id>/file?path=/abs/file.md"`,
    },
    {
      method: "PUT",
      path: "/sessions/:id/file",
      auth: true,
      summary: "Save text to a file inside the session's working folders",
      body: {
        path: "absolute file path",
        text: "string — the whole file",
        baseMtimeMs: "number | null — mtimeMs it was read at; refuses if the file changed since. null overwrites",
      },
      response: "{ ok: true, mtimeMs } | { ok: false, conflict: true, mtimeMs } — nothing written on conflict",
      example:
        `curl -s -X PUT -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"path":"/abs/file.md","text":"hi","baseMtimeMs":null}' ${b}/sessions/<id>/file`,
    },
    {
      method: "POST",
      path: "/files/open",
      auth: true,
      summary: "Show files on this computer's screen as tabs in the active session's file explorer; refused from other devices",
      body: { paths: "string[] — absolute file paths; anything that isn't a file is skipped" },
      response: "{ ok: true }",
      example:
        `curl -s -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" ` +
        `-d '{"paths":["/abs/file.md"]}' ${b}/files/open`,
    },
  ];
}
