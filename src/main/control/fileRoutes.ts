import * as path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { SessionManager } from "../sessions/SessionManager";
import { listSessionDir } from "../files/listSessionDir";
import { readSessionFile } from "../files/readSessionFile";
import { workingFolderRoot } from "../files/workingFolderRoot";
import { writeSessionFile } from "../files/writeSessionFile";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

/** An absolute path, or throws so the caller answers 400. */
function absolutePath(value: unknown): string {
  if (typeof value !== "string" || !path.isAbsolute(value)) throw new Error("path must be an absolute path");
  return path.normalize(value);
}

/**
 * The mobile file explorer: list folders, read files and save text, only inside the session's working
 * folders (unlike the desktop editor's Open File, which can reach anywhere on the Mac).
 */
export async function handleFileRequest(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  url: URL,
  sessionId: string,
  target: "files" | "file",
  sessions: SessionManager,
): Promise<void> {
  const session = sessions.getSession(sessionId);
  if (!session) return sendJson(res, 404, { error: "Session not found" });

  if (target === "files" && method === "GET") {
    const dir = absolutePath(url.searchParams.get("path"));
    return sendJson(res, 200, await listSessionDir(workingFolderRoot(session, dir), dir));
  }
  if (target === "file" && method === "GET") {
    const file = absolutePath(url.searchParams.get("path"));
    workingFolderRoot(session, file);
    return sendJson(res, 200, await readSessionFile(session.cwd, file));
  }
  if (target === "file" && method === "PUT") {
    const body = await readJson(req);
    const file = absolutePath(body.path);
    if (typeof body.text !== "string") return sendJson(res, 400, { error: "text is required" });
    const base = body.baseMtimeMs ?? null;
    if (base !== null && typeof base !== "number") return sendJson(res, 400, { error: "baseMtimeMs must be a number or null" });
    workingFolderRoot(session, file, true);
    return sendJson(res, 200, await writeSessionFile(session.cwd, file, body.text, base));
  }
  return sendJson(res, 404, { error: "Not found" });
}
