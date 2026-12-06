import { isSessionSnoozed } from "../isSessionSnoozed";
import type { Session } from "../session";

export function sessionRailSections(pinned: Session[], unpinned: Session[]) {
  const snoozed: Session[] = [];
  const recent: Session[] = [];
  for (const session of unpinned) {
    (isSessionSnoozed(session) ? snoozed : recent).push(session);
  }
  return [
    { title: "Pinned", sessions: pinned },
    { title: "Snoozed", sessions: snoozed },
    { title: "Recent", sessions: recent },
  ] as const;
}
