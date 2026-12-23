import type { ManagedSession } from "./ManagedSession";

/** Call off what a usage limit left pending: the resume when it resets, and Auto continue. */
export function clearUsageLimitResume(session: ManagedSession): void {
  session.resumeAt = undefined;
  session.resumePrompt = undefined;
  session.autoContinue = undefined;
}
