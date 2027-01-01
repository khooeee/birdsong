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
};

/**
 * Wakes snoozed sessions into Pinned, each with its notice. Home keeps its place, and replaced or cancelled snoozes
 * are skipped. `workflow` returns what carries a workflow on when it was waiting on the snooze.
 * The returned promise tracks persistence of the rail and snooze state. Notices and workflows follow independently.
 */
export function endSnoozes(
  deps: SessionDeps, ended: Ended[],
  workflow: (session: ManagedSession, snooze: SessionSnooze, end: SnoozeEnd) => (() => Promise<void>) | undefined,
): Promise<void> {
  const { state, persistence } = deps;
  const notices = ended.flatMap(({ session, snooze, end }) => {
    if (session.snooze !== snooze) return [];
    delete session.snooze;
    state.railLists = pinSessionInLists(state.railLists, session.id);
    return [{ sessionId: session.id, snooze, notice: snoozeEndedNotice(end), next: workflow(session, snooze, end) }];
  });
  if (!notices.length) return Promise.resolve();
  state.emitSessions();
  const saved = persistence.persist();
  void saved.catch((error) => console.warn("[snooze] Could not save ended snoozes:", error));
  for (const { sessionId, snooze, notice, next } of notices) {
    void announceSnoozeWake(deps, sessionId, snooze, notice, next)
      .catch((error) => console.warn("[snooze] Could not add the snooze notice:", error));
  }
  return saved;
}
