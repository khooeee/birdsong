import { isRecord } from "./isRecord";
import { nonBlankText } from "./nonBlankText";

/** Prefer the ACP RequestError's `data.details`, or `data.message` (Codex), over the generic "Internal error". */
export function formatAgentError(error: unknown): string {
  if (!isRecord(error)) return stripIpcPrefix(String(error));
  const { message, data } = error;
  if (isRecord(data)) {
    const details = nonBlankText(data.details);
    if (details) return details;
    const inner = nonBlankText(data.message);
    if (message === "Internal error" && inner) return inner;
  }
  return stripIpcPrefix(nonBlankText(message) ?? String(error));
}

function stripIpcPrefix(message: string): string {
  return message.replace(/^Error invoking remote method '[^']+':\s*/u, "");
}
