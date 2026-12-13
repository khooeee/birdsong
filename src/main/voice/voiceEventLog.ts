import { appendFileSync, writeFileSync } from "node:fs";
import { isRecord } from "../../shared/isRecord";
import { voiceEventsLogPath } from "../storage/userDataPaths";

/**
 * One JSON line per realtime server event, without content: type, ids and payload sizes. Voice replies only
 * stream their text when Inworld sends transcript deltas during playback, so this log shows what actually arrives.
 */
export function resetVoiceEventLog(): void {
  try {
    writeFileSync(voiceEventsLogPath(), "");
  } catch {
    // Logging must never break a call.
  }
}

export function logVoiceEvent(event: Record<string, unknown>): void {
  try {
    const response = isRecord(event.response) ? event.response : undefined;
    const line = JSON.stringify({
      t: Date.now(),
      type: event.type,
      rid: response?.id ?? event.response_id,
      iid: event.item_id,
      d: typeof event.delta === "string" ? event.delta.length : undefined,
      tr: typeof event.transcript === "string" ? event.transcript.length : undefined,
    });
    appendFileSync(voiceEventsLogPath(), `${line}\n`);
  } catch {
    // Logging must never break a call.
  }
}
