import { isSessionSnoozed } from "../../shared/isSessionSnoozed";
import type { Session } from "../../shared/session";

/** What a session is up to, in the few words that fit under its title on the CoreS3; `attention` colors them. */
export function cores3SessionNote(session: Session): { note: string; attention: boolean } {
  if (session.permissionRequest || session.question) return { note: "Needs your answer", attention: true };
  if (session.status === "error") return { note: "Stopped by an error", attention: true };
  if (session.status === "running" || session.status === "connecting") return { note: "Working", attention: false };
  if (session.unread) return { note: "New reply", attention: true };
  if (isSessionSnoozed(session)) return { note: "Snoozed", attention: false };
  return { note: "Ready", attention: false };
}
