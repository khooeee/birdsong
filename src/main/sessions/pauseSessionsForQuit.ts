import { errorMessage } from "../../shared/errorMessage";
import type { Session } from "../../shared/session";
import type { SessionState } from "./SessionState";
import type { SessionDeps } from "./SessionDeps";
import { interruptedSessionIds } from "./interruptedSessionIds";

/** How long to wait for an agent to accept cancel before quitting anyway. */
const PAUSE_WAIT_MS = 1500;

/** Pause every mid-turn chat and remember it, so reopening can resume it. */
export async function pauseSessionsForQuit({ state }: SessionDeps, interruptedIds: string[]): Promise<void> {
  const ids = new Set([...interruptedIds, ...interruptedSessionIds(state)]);
  const running = [...ids]
    .map((id) => state.sessions.get(id))
    .filter((session): session is Session => !!session);
  await Promise.all(running.map((session) => pauseOne(state, session)));
}

async function pauseOne(state: SessionState, session: Session): Promise<void> {
  session.paused = true;
  const cancel = state.agents.get(session.id)?.cancel();
  if (!cancel) return;
  await Promise.race([
    cancel.catch((error: unknown) => {
      console.warn(`[quit] could not pause ${session.id}:`, errorMessage(error));
    }),
    new Promise((resolve) => setTimeout(resolve, PAUSE_WAIT_MS)),
  ]);
}
