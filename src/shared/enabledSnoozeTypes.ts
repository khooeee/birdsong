import type { SnoozePreference } from "./snoozePreferences";
import { SNOOZE_TYPES, type SnoozeType } from "./snoozeTypes";

/** Only new snoozes use this list. Restoring, running and cancelling use the full catalog. */
export function enabledSnoozeTypes(preferences: readonly SnoozePreference[]): SnoozeType[] {
  const types = new Map(SNOOZE_TYPES.map((entry) => [entry.type, entry]));
  return preferences.flatMap(({ type, enabled }) => enabled ? types.get(type) ?? [] : []);
}
