import type { IncomingMessage, ServerResponse } from "node:http";
import { drawDiagram } from "../diagrams/drawDiagram";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

/** Far above any diagram that fits a phone; a longer one would hold up the whole app while it draws. */
const MAX_SOURCE_LENGTH = 50_000;

/** POST /diagrams draws mermaid source for a phone, which can't. Returns false for any other request. */
export async function handleDiagramRequest(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  pathname: string,
): Promise<boolean> {
  if (method !== "POST" || pathname !== "/diagrams") return false;
  const { source, theme, scale } = await readJson(req);
  if (typeof source !== "string" || !source.trim()) {
    sendJson(res, 400, { error: "source is required" });
  } else if (theme !== "light" && theme !== "dark") {
    sendJson(res, 400, { error: "theme must be light or dark" });
  } else if (typeof scale !== "number" || !(scale >= 1 && scale <= 16)) {
    sendJson(res, 400, { error: "scale must be from 1 to 16" });
  } else if (source.length > MAX_SOURCE_LENGTH) {
    sendJson(res, 413, { error: "The diagram is too long to draw." });
  } else {
    const image = await drawDiagram(source, theme, scale);
    sendJson(res, image ? 200 : 422, image ?? { error: "The diagram has a mistake." });
  }
  return true;
}
