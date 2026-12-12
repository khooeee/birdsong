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
 * Ends snoozes that came due, each with its notice and prompt. A session stays in Snoozed until its last snooze ends,
 * then wakes into Pinned; Home keeps its place. `workflow` returns what carries on a workflow that waited on a snooze,
 * which takes the place of its prompt.
 */
export function endSnoozes(
  deps: SessionDeps, ended: Ended[],
  workflow: (session: ManagedSession, snooze: SessionSnooze, end: SnoozeEnd) => (() => Promise<void>) | undefined,
): void {
  const { state, persistence } = deps;
  const notices = ended.flatMap(({ session, snooze, end, prompt }) => {
    const pending = session.snoozes ?? [];
    const remaining = pending.filter((other) => other !== snooze);
    if (remaining.length === pending.length) return [];
    if (remaining.length) session.snoozes = remaining;
    else {
      delete session.snoozes;
      state.railLists = pinSessionInLists(state.railLists, session.id);
    }
    const notice = snoozeEndedNotice(end, remaining.length);
    const next = workflow(session, snooze, end) ?? prompt;
    return [{ sessionId: session.id, notice, next, woke: !remaining.length }];
  });
  if (!notices.length) return;
  state.emitSessions();
  void persistence.persist().catch((error) => console.warn("[snooze] Could not save ended snoozes:", error));
  for (const { sessionId, notice, next, woke } of notices) {
    void announceSnoozeWake(deps, sessionId, notice, next, woke)
      .catch((error) => console.warn("[snooze] Could not add the snooze notice:", error));
  }
}
