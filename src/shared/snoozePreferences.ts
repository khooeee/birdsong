import { isRecord } from "./isRecord";
import { SNOOZE_TYPES, type SnoozeType } from "./snoozeTypes";

export type SnoozePreference = { type: SnoozeType["type"]; enabled: boolean };

// Types on by default. One left out starts off, even on a fresh install.
const onByDefault = new Set<string>([
  "manual", "time", "session", "github.checks", "github.approval", "github.merge",
  "github.checksAndComments", "github.commitStatus", "github.issue",
] satisfies SnoozeType["type"][]);

/** Restore the saved order once per known type, then append any new or missing entries. */
export function snoozePreferences(raw?: unknown): SnoozePreference[] {
  const remaining = new Map<string, SnoozeType>(SNOOZE_TYPES.map((entry) => [entry.type, entry]));
  const preferences: SnoozePreference[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!isRecord(item) || typeof item.type !== "string" || typeof item.enabled !== "boolean") continue;
      const entry = remaining.get(item.type);
      if (!entry) continue;
      preferences.push({ type: entry.type, enabled: item.enabled });
      remaining.delete(entry.type);
    }
  }
  for (const { type } of remaining.values()) preferences.push({ type, enabled: onByDefault.has(type) });
  return preferences;
}
