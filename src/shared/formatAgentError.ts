/** Prefer the ACP RequestError's `data.details`, or `data.message` (Codex), over the generic "Internal error". */
export function formatAgentError(error: unknown): string {
  if (!error || typeof error !== "object") return stripIpcPrefix(String(error));
  const err = error as { message?: unknown; data?: unknown };
  const data = err.data;
  if (data && typeof data === "object") {
    const { details, message } = data as { details?: unknown; message?: unknown };
    if (typeof details === "string" && details.trim()) return details;
    if (err.message === "Internal error" && typeof message === "string" && message.trim()) return message;
  }
  if (typeof err.message === "string" && err.message.trim()) {
    return stripIpcPrefix(err.message);
  }
  return stripIpcPrefix(String(error));
}

function stripIpcPrefix(message: string): string {
  return message.replace(/^Error invoking remote method '[^']+':\s*/u, "");
}
