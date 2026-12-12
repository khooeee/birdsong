import type { SessionSnooze } from "../../shared/sessionSnooze";
import { pinSessionInLists } from "../railLists/pinSessionInLists";
import { announceSnoozeWake } from "./announceSnoozeWake";
import type { ManagedSession } from "./ManagedSession";
import type { SessionDeps } from "./SessionDeps";
import { snoozeEndedNotice, type SnoozeEnd } from "./snoozeEndedNotice";

type Ended = {
  session: ManagedSession;
  snooze: SessionSnooze;
  end: SnoozeEnd;
  prompt?: string;
};

/**
 * Ends snoozes that came due, each with its notice and prompt, and wakes their sessions into Pinned; Home keeps its
 * place. A snooze that was replaced or cancelled meanwhile is skipped. `workflow` returns what carries on a workflow
 * that waited on a snooze, which takes the place of its prompt.
 */
export function endSnoozes(
  deps: SessionDeps, ended: Ended[],
  workflow: (session: ManagedSession, snooze: SessionSnooze, end: SnoozeEnd) => (() => Promise<void>) | undefined,
): void {
  const { state, persistence } = deps;
  const notices = ended.flatMap(({ session, snooze, end, prompt }) => {
    if (session.snooze !== snooze) return [];
    delete session.snooze;
    state.railLists = pinSessionInLists(state.railLists, session.id);
    return [{ sessionId: session.id, notice: snoozeEndedNotice(end), next: workflow(session, snooze, end) ?? prompt }];
  });
  if (!notices.length) return;
  state.emitSessions();
  void persistence.persist().catch((error) => console.warn("[snooze] Could not save ended snoozes:", error));
  for (const { sessionId, notice, next } of notices) {
    void announceSnoozeWake(deps, sessionId, notice, next)
      .catch((error) => console.warn("[snooze] Could not add the snooze notice:", error));
  }
}
