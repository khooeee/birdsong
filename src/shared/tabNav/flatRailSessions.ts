import type { Session } from "../session";
import { sessionRailSections } from "./sessionRailSections";

/** Session order as displayed in the rail. */
export function flatRailSessions(pinned: Session[], unpinned: Session[]): Session[] {
  return sessionRailSections(pinned, unpinned).flatMap((section) => section.sessions);
}
