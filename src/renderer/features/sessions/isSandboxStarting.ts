import type { Session } from "../../../shared/session";

/** Whether a session's sandbox is being set up or Claude is starting in it, which Stop calls off. */
export function isSandboxStarting(session: Session): boolean {
  return !!session.sandbox && session.status === "connecting";
}
