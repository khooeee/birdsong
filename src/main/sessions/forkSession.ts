import type { Session } from "../../shared/session";
import { attachPriorAgent } from "../handoff/attachPriorAgent";
import { forkSessionAtEvent } from "./forkSessionAtEvent";
import type { SessionDeps } from "./SessionDeps";
import type { SessionView } from "./SessionView";

/** Fork a session (optionally at an event) into a new rail entry that keeps the source's pin; `view` switches to it. */
export async function forkSession(
  { state, persistence, hydration, agents }: SessionDeps,
  sessionId: string,
  eventId: string | undefined,
  view: SessionView | null,
): Promise<Session> {
  if (!(await hydration.ensure(sessionId))) throw new Error("Session not found");
  if (state.sessions.get(sessionId)?.sandbox) throw new Error("Sandbox sessions cannot be forked.");
  // A fork of a pinned session is pinned too; an unpinned source forks unpinned.
  const pin = state.railLists.pinnedIds.includes(sessionId);
  return forkSessionAtEvent({
    getSession: (id) => state.sessions.get(id),
    getTranscript: (id) => state.transcripts.get(id) ?? [],
    listTitles: () => [...state.sessions.values()].map((session) => session.title),
    ensureSession: async (session) => agents.ensureSession(session),
    attachPriorAgent,
    forkSupport: (agent) => state.forkSupport.flags(agent),
    callbacksFor: (session) => agents.callbacksFor(session),
    setSession: (id, session) => { state.agents.set(id, session); },
    addSession: (session, transcript) => {
      state.prependSession(session, pin);
      state.transcripts.set(session.id, transcript);
      state.refreshPullRequests(session.id);
      state.hydrated.add(session.id);
      void state.subagentTranscripts.copySession(sessionId, session.id).catch(() => undefined);
    },
    setActiveSession: (id) => { if (view) view.activeTabId = id; },
    emitSessions: () => state.emitSessions(),
    send: state.send,
    persist: () => persistence.persist(),
  }, sessionId, eventId);
}
