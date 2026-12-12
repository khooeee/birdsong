import type { Session } from "../../../shared/session";

/** Names from the full rail, including sessions hidden by the current filter. */
export function snoozeGroups(sessions: readonly Session[]): string[] {
  const names = sessions.flatMap(({ snooze }) => snooze?.kind === "manual" ? [snooze.group] : []);
  return [...new Set(names)].sort((a, b) => a.localeCompare(b));
}
