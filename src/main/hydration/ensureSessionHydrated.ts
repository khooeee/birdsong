import type { Session } from "../../shared/session";
import { loadSessionMeta } from "../storage/sessionMeta";
import { loadTranscript } from "../storage/sessionTranscripts";
import { finalizeStalledTurns } from "../sessions/finalizeStalledTurns";
import { forgetMissingSession } from "./forgetMissingSession";
import type { SessionState } from "../sessions/SessionState";
import type { SessionPersistence } from "../sessions/SessionPersistence";

/** Load meta + transcript into memory the first time a session is opened. */
export async function ensureSessionHydrated(
  state: SessionState,
  persistence: SessionPersistence,
  sessionId: string,
): Promise<Session | null> {
  const session = state.sessions.get(sessionId);
  if (!session) return null;
  if (state.hydrated.has(sessionId)) return session;
  const meta = await loadSessionMeta(sessionId);
  if (!meta) {
    forgetMissingSession(state, persistence, sessionId);
    return null;
  }
  session.title = meta.title;
  session.agent = meta.agent;
  session.cwd = meta.cwd;
  // Working folders are loaded with the rail and can be edited before the transcript is hydrated.
  session.agentSessionId = meta.agentSessionId;
  session.usage = meta.usage;
  session.modelConfig = meta.modelConfig;
  session.cron = meta.cron;
  session.autoTitle = meta.autoTitle;
  const loaded = await loadTranscript(sessionId);
  const items = finalizeStalledTurns(loaded);
  state.transcripts.set(sessionId, items);
  state.hydrated.add(sessionId);
  state.refreshPullRequests(sessionId);
  state.emitSessions();
  if (items !== loaded) persistence.queuePersist();
  return session;
}
