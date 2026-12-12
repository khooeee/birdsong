import { PULL_REQUEST_TYPES } from "../../shared/pullRequestTypes";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import type { SnoozeRequest } from "../../shared/snoozeRequest";
import { localIsoTime } from "../storage/localIsoTime";

/** A snooze in snooze_session's own field names, also readable when its type has since been disabled. */
export function snoozeSummary(snooze: SessionSnooze): SnoozeRequest {
  if (snooze.kind === "manual") return { type: "manual", inputs: { group: snooze.group } };
  const prompt = snooze.prompt ? { prompt: snooze.prompt } : {};
  if (snooze.kind === "time") return { type: "time", inputs: { at: localIsoTime(new Date(snooze.until)) }, ...prompt };
  if (snooze.kind === "session") return { type: "session", inputs: { afterSessionId: snooze.sessionId }, ...prompt };
  return { type: PULL_REQUEST_TYPES[snooze.condition].type, inputs: { url: snooze.url }, ...prompt };
}
