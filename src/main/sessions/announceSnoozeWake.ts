import type { SessionSnooze } from "../../shared/sessionSnooze";
import { addSessionNotice } from "./addSessionNotice";
import type { SessionDeps } from "./SessionDeps";
import { snoozeLink } from "./snoozeLink";

/**
 * Adds the notice for a snooze that ended, reported like a finished turn. When a workflow waited on the snooze, the
 * notice stays quiet and the workflow's `next` step follows.
 */
export async function announceSnoozeWake(
  deps: SessionDeps, sessionId: string, snooze: SessionSnooze, notice: string, next: (() => Promise<void>) | undefined,
): Promise<void> {
  await addSessionNotice(deps, sessionId, notice, { report: next ? "none" : "finished", link: snoozeLink(snooze) });
  await next?.();
}
