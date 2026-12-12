import type { IncomingMessage } from "node:http";
import { readBody } from "./readBody";

/** Read a request body that must be a JSON object. An empty body yields an empty object. */
export async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const body = await readBody(req, Infinity);
  if (!body?.length) return {};
  const parsed: unknown = JSON.parse(body.toString("utf8"));
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("JSON object body required");
  }
  return parsed as Record<string, unknown>;
}
