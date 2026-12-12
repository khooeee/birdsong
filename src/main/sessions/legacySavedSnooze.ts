import type { PersistedState } from "../../shared/persistedState";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import { legacySnooze } from "./legacySnooze";

/**
 * The snooze a session had in the state file, from before each session kept its own in its meta file and could have
 * several. Keeps the one added last, as snoozing again now replaces the snooze.
 */
export function legacySavedSnooze(saved: PersistedState, sessionId: string): SessionSnooze | undefined {
  const entries = saved.snoozes?.[sessionId];
  if (!Array.isArray(entries)) return undefined;
  return entries.map(legacySnooze).filter((snooze) => snooze !== undefined).at(-1);
}
