import type { Session } from "./session";

export function isSessionSnoozed(session: Session): boolean {
  return !!session.snooze;
}
