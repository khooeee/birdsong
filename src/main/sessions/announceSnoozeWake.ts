import { errorMessage } from "../../shared/errorMessage";
import { addSessionNotice } from "./addSessionNotice";
import { promptSession } from "./promptSession";
import type { SessionDeps } from "./SessionDeps";

/**
 * Adds the notice for a snooze that ended. With something `next`, the notice stays quiet and that follows: a wake
 * prompt, queued behind any running turn and reported by its own turn, or a workflow's next step. With nothing, the
 * notice reports like a finished turn.
 */
export async function announceSnoozeWake(
  deps: SessionDeps, sessionId: string, notice: string, next: string | (() => Promise<void>) | undefined,
): Promise<void> {
  await addSessionNotice(deps, sessionId, notice, { report: next ? "none" : "finished" });
  if (!next) return;
  if (typeof next === "function") return next();
  try {
    await promptSession(deps, sessionId, next, { queue: true });
  } catch (error) {
    await addSessionNotice(deps, sessionId, `⚠️ Couldn't send the snooze prompt: ${errorMessage(error)}`);
  }
}
