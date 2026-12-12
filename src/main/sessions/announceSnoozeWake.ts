import { errorMessage } from "../../shared/errorMessage";
import { addSessionNotice } from "./addSessionNotice";
import { promptSession } from "./promptSession";
import type { SessionDeps } from "./SessionDeps";

/**
 * Adds the notice for a snooze that ended. With something `next`, the notice stays quiet and that follows: a wake
 * prompt, queued behind any running turn and reported by its own turn, or a workflow's next step. With nothing, the
 * snooze that wakes the session reports like a finished turn, and an earlier one only marks it unread.
 */
export async function announceSnoozeWake(
  deps: SessionDeps, sessionId: string, notice: string, next: string | (() => Promise<void>) | undefined, woke: boolean,
): Promise<void> {
  await addSessionNotice(deps, sessionId, notice, { report: next ? "none" : woke ? "finished" : "unread" });
  if (!next) return;
  if (typeof next === "function") return next();
  try {
    await promptSession(deps, sessionId, next, { queue: true });
  } catch (error) {
    await addSessionNotice(deps, sessionId, `⚠️ Couldn't send the snooze prompt: ${errorMessage(error)}`);
  }
}
