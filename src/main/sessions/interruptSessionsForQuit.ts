import { setTimeout as sleep } from "node:timers/promises";
import { errorMessage } from "../../shared/errorMessage";
import type { Session } from "../../shared/session";
import type { SessionState } from "./SessionState";
import type { SessionDeps } from "./SessionDeps";
import { interruptedSessionIds } from "./interruptedSessionIds";
import { stopSending } from "./stopSending";

/** How long to wait for an agent to accept cancel before quitting anyway. */
const CANCEL_WAIT_MS = 1500;

/** Remember and cancel mid-turn sessions so they can resume after relaunch. */
export async function interruptSessionsForQuit({ state }: SessionDeps, interruptedIds: string[]): Promise<void> {
  const ids = new Set([...interruptedIds, ...interruptedSessionIds(state)]);
  const running = [...ids]
    .map((id) => state.sessions.get(id))
    .filter((session): session is Session => !!session);
  await Promise.all(running.map((session) => interruptSession(state, session)));
}

async function interruptSession(state: SessionState, session: Session): Promise<void> {
  session.interrupted = true;
  // A message still waiting for its agent stays in the chat as unsent.
  if (stopSending(state, session.id)) return;
  const cancel = state.agents.get(session.id)?.cancel();
  if (!cancel) return;
  await Promise.race([
    cancel.catch((error: unknown) => {
      console.warn(`[quit] could not interrupt ${session.id}:`, errorMessage(error));
    }),
    sleep(CANCEL_WAIT_MS),
  ]);
}
