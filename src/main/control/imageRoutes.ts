import type { IncomingMessage, ServerResponse } from "node:http";
import type { SessionManager } from "../sessions/SessionManager";
import { imageExtension } from "../images/imageExtension";
import { MAX_IMAGE_BYTES } from "../images/maxImageBytes";
import { savePastedImage } from "../images/savePastedImage";
import { readBody } from "./readBody";
import { sendJson } from "./sendJson";

/**
 * An image from the phone or tablet, sent as the raw body with its image Content-Type. It is saved like a
 * desktop paste, and the reply's path goes into the prompt, where the agent reads the file.
 */
export async function handleImageUpload(
  req: IncomingMessage,
  res: ServerResponse,
  sessionId: string,
  sessions: SessionManager,
): Promise<void> {
  if (!sessions.getSession(sessionId)) return sendJson(res, 404, { error: "Session not found" });
  const mimeType = (req.headers["content-type"] ?? "").split(";")[0]!.trim();
  if (!imageExtension(mimeType)) {
    req.resume();
    return sendJson(res, 415, { error: "Send a PNG, JPEG, GIF or WebP image." });
  }
  const bytes = await readBody(req, MAX_IMAGE_BYTES);
  if (!bytes) return sendJson(res, 413, { error: "The image is larger than 20 MB." });
  if (!bytes.byteLength) return sendJson(res, 400, { error: "The image was empty." });
  return sendJson(res, 200, { path: await savePastedImage(bytes, mimeType) });
}
