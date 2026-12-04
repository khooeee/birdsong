import type { ManagedSession } from "./ManagedSession";

export function clearUsageLimitResume(session: ManagedSession): void {
  session.resumeAt = undefined;
  session.resumePrompt = undefined;
}
