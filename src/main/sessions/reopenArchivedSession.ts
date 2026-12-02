import type { Session } from "../../shared/session";
import { enforceSessionListMax } from "./enforceSessionListMax";
import type { SessionDeps } from "./SessionDeps";

/** Reopen an archived session onto the rail without shifting desktop focus. */
export async function reopenArchivedSession(
  deps: SessionDeps,
  sessionId: string,
): Promise<Session | null> {
  const { state, hydration, persistence } = deps;
  if (state.sessions.has(sessionId)) {
    const existing = await hydration.ensure(sessionId);
    return existing ? (state.sessionPayload(existing) ?? null) : null;
  }
  const session = await hydration.reopen(sessionId);
  if (!session) {
    hydration.forgetMissing(sessionId);
    return null;
  }
  await enforceSessionListMax(deps, session.id);
  state.emitSessions();
  void persistence.persist();
  return state.sessionPayload(session) ?? session;
}
