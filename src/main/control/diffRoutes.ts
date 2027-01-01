import type { ServerResponse } from "node:http";
import { listGitDiff } from "../git/listGitDiff";
import { readGitPatch } from "../git/readGitPatch";
import { requireSession } from "../sessions/requireSession";
import type { SessionManager } from "../sessions/SessionManager";
import { sendJson } from "./sendJson";

/** Read-only Git review for the session's registered worktrees. */
export async function handleDiffRequest(
  res: ServerResponse, url: URL, sessionId: string, patch: boolean, sessions: SessionManager,
): Promise<void> {
  const { workingFolders: folders } = requireSession(sessions, sessionId);
  const query = url.searchParams;
  const scope = query.get("scope") ?? "all";
  if (scope !== "all" && scope !== "staged" && scope !== "unstaged") {
    return sendJson(res, 400, { error: "Unknown diff scope." });
  }
  if (!patch) return sendJson(res, 200, await listGitDiff(folders, scope));

  const root = query.get("root");
  const path = query.get("path");
  const fullContext = query.get("fullContext");
  if (!root || !path) return sendJson(res, 400, { error: "root and path are required" });
  if (fullContext !== null && fullContext !== "true" && fullContext !== "false") {
    return sendJson(res, 400, { error: "fullContext must be true or false" });
  }
  const result = await readGitPatch(folders, root, path, query.get("oldPath") ?? undefined, scope, fullContext === "true");
  return sendJson(res, 200, result);
}
