import { randomUUID } from "node:crypto";

/** A short id for a new snooze, unique among one session's few pending snoozes and easy for an agent to repeat. */
export function newSnoozeId(): string {
  return randomUUID().slice(0, 8);
}
