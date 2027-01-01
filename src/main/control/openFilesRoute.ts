import * as path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

/** Open files on this computer's screen as tabs in the active session, for the `birdsong` command. */
export async function handleOpenFiles(
  req: IncomingMessage,
  res: ServerResponse,
  openFiles: (paths: string[]) => void,
): Promise<void> {
  const { paths } = await readJson(req);
  const valid = Array.isArray(paths) && paths.length > 0 &&
    paths.every((file) => typeof file === "string" && path.isAbsolute(file));
  if (!valid) return sendJson(res, 400, { error: "paths must be a list of absolute file paths" });
  openFiles(paths as string[]);
  return sendJson(res, 200, { ok: true });
}
