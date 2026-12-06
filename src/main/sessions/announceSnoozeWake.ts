import { errorMessage } from "../../shared/errorMessage";
import { addSessionNotice } from "./addSessionNotice";
import { promptSession } from "./promptSession";
import type { SessionDeps } from "./SessionDeps";

/**
 * Adds the notice for a session back from snooze. With a wake prompt, the notice stays quiet and the prompt follows,
 * queued behind any running turn; its turn plays the sound and sends the alert when it finishes.
 */
export async function announceSnoozeWake(deps: SessionDeps, sessionId: string, notice: string, prompt?: string): Promise<void> {
  await addSessionNotice(deps, sessionId, notice, { announce: !prompt });
  if (!prompt) return;
  try {
    await promptSession(deps, sessionId, prompt, { queue: true });
  } catch (error) {
    await addSessionNotice(deps, sessionId, `⚠️ Couldn't send the snooze prompt: ${errorMessage(error)}`);
  }
}
