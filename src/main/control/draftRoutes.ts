import type { IncomingMessage, ServerResponse } from "node:http";
import type { ComposerDrafts } from "../sessions/ComposerDrafts";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

export async function handleDraftRequest(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  pathname: string,
  drafts: ComposerDrafts,
): Promise<boolean> {
  const match = /^\/sessions\/([^/]+)\/draft$/.exec(pathname);
  if (!match || method !== "PUT") return false;
  const sessionId = decodeURIComponent(match[1]!);
  const { text } = await readJson(req);
  if (typeof text !== "string") sendJson(res, 400, { error: "Draft text is required" });
  else sendJson(res, 200, await drafts.save(sessionId, text));
  return true;
}
