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
 * Wakes snoozed sessions into Pinned, each with its notice and prompt. Home keeps its place, and replaced or
 * cancelled snoozes are skipped. `workflow` takes the place of the prompt when a workflow was waiting on the snooze.
 * The returned promise tracks persistence of the rail and snooze state. Notices and prompts follow independently.
 */
export function endSnoozes(
  deps: SessionDeps, ended: Ended[],
  workflow: (session: ManagedSession, snooze: SessionSnooze, end: SnoozeEnd) => (() => Promise<void>) | undefined,
): Promise<void> {
  const { state, persistence } = deps;
  const notices = ended.flatMap(({ session, snooze, end, prompt }) => {
    if (session.snooze !== snooze) return [];
    delete session.snooze;
    state.railLists = pinSessionInLists(state.railLists, session.id);
    return [{ sessionId: session.id, notice: snoozeEndedNotice(end), next: workflow(session, snooze, end) ?? prompt }];
  });
  if (!notices.length) return Promise.resolve();
  state.emitSessions();
  const saved = persistence.persist();
  void saved.catch((error) => console.warn("[snooze] Could not save ended snoozes:", error));
  for (const { sessionId, notice, next } of notices) {
    void announceSnoozeWake(deps, sessionId, notice, next)
      .catch((error) => console.warn("[snooze] Could not add the snooze notice:", error));
  }
  return saved;
}
