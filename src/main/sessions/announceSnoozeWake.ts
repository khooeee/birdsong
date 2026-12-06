import { errorMessage } from "../../shared/errorMessage";
import { addSessionNotice } from "./addSessionNotice";
import { promptSession } from "./promptSession";
import type { SessionDeps } from "./SessionDeps";

/**
 * Adds the notice for a snooze that ended. With a wake prompt, the notice stays quiet and the prompt follows, queued
 * behind any running turn; its turn reports itself when it finishes. Without one, the snooze that wakes the session
 * reports like a finished turn, and an earlier one only marks it unread.
 */
export async function announceSnoozeWake(
  deps: SessionDeps, sessionId: string, notice: string, prompt: string | undefined, woke: boolean,
): Promise<void> {
  await addSessionNotice(deps, sessionId, notice, { report: prompt ? "none" : woke ? "finished" : "unread" });
  if (!prompt) return;
  try {
    await promptSession(deps, sessionId, prompt, { queue: true });
  } catch (error) {
    await addSessionNotice(deps, sessionId, `⚠️ Couldn't send the snooze prompt: ${errorMessage(error)}`);
  }
}
