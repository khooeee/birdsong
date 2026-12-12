import { isRecord } from "../../shared/isRecord";

function detail(error: unknown): string | null {
  if (typeof error === "string") return error.trim() || null;
  if (!isRecord(error)) return null;
  for (const value of [error.message, error.errorMessage, error.reason, error.code]) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

/** Error text from a realtime `error` event or a failed `response.done`; null when it is neither (or is ignorable). */
export function realtimeErrorMessage(event: Record<string, unknown>, priorError: string | null = null): string | null {
  if (event.type === "error") {
    // Inworld's own capacity notice; the session carries on.
    if (event.errorType === "SESSION_RESOURCES_EXHAUSTED") return null;
    return detail(event.error) ?? detail(event) ?? detail(event.errorType) ?? "Unknown realtime error";
  }
  if (event.type === "response.done") {
    const { response } = event;
    if (!isRecord(response) || response.status !== "failed") return null;
    const details = response.status_details;
    const error = isRecord(details) ? detail(details.error) : null;
    return error ?? detail(details) ?? detail(response.error) ?? priorError ?? "The response failed";
  }
  return null;
}
