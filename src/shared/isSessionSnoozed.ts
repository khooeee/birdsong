import type { Session } from "./session";

export function isSessionSnoozed(session: Session): boolean {
  return (session.snoozes?.length ?? 0) > 0;
}
