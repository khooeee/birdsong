import { addSessionNotice } from "./addSessionNotice";
import type { SessionDeps } from "./SessionDeps";

/**
 * Adds the notice for a snooze that ended, reported like a finished turn. When a workflow waited on the snooze, the
 * notice stays quiet and the workflow's `next` step follows.
 */
export async function announceSnoozeWake(
  deps: SessionDeps, sessionId: string, notice: string, next: (() => Promise<void>) | undefined,
): Promise<void> {
  await addSessionNotice(deps, sessionId, notice, { report: next ? "none" : "finished" });
  await next?.();
}
