import { PullRequestTracker } from "../pullRequests/PullRequestTracker";
import { metaFromSession } from "../storage/metaFromSession";
import { saveSessionMeta } from "../storage/sessionMeta";
import type { SessionRail } from "./SessionRail";
import type { SessionState } from "./SessionState";

/** Pull request tracking for rail sessions; a finished turn looks again, since it may have opened or merged one. */
export function trackSessionPullRequests(state: SessionState, rail: SessionRail): PullRequestTracker {
  const tracker = new PullRequestTracker({
    sessions: () => [...state.sessions.values()],
    session: (id) => state.sessions.get(id),
    // Home is never unpinned.
    isPinned: (id) => id !== state.homeId && state.railLists.pinnedIds.includes(id),
    unpin: (id) => rail.unpin(id),
    save: (session) => {
      state.emitSessions();
      void saveSessionMeta(session.id, metaFromSession(session)).catch(console.error);
    },
  });
  state.listeners.subscribe((channel, payload) => {
    if (channel === "prompt:complete") tracker.discover([(payload as { sessionId: string }).sessionId]);
  });
  return tracker;
}
