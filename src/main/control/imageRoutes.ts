import type { IncomingMessage, ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { requireSession } from "../sessions/requireSession";
import type { SessionManager } from "../sessions/SessionManager";
import { imageExtension } from "../images/imageExtension";
import { imageMimeType } from "../images/imageMimeType";
import { isStoredImageName } from "../images/isStoredImageName";
import { imagesDir } from "../storage/userDataPaths";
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
  requireSession(sessions, sessionId);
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

/**
 * Serve a saved transcript image's raw bytes (GET /images/:name). Only names storeImage wrote are served,
 * so a name can never reach outside the images dir.
 */
export async function handleImageDownload(res: ServerResponse, name: string): Promise<void> {
  if (!isStoredImageName(name)) return sendJson(res, 404, { error: "Not found" });
  const contentType = imageMimeType(name);
  try {
    const bytes = await readFile(path.join(imagesDir(), name));
    res.writeHead(200, { "Content-Type": contentType ?? "application/octet-stream", "Content-Length": bytes.byteLength });
    res.end(bytes);
  } catch {
    return sendJson(res, 404, { error: "Not found" });
  }
}
