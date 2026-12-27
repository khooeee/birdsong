import type { Session } from "../../shared/session";
import { loadSessionMeta } from "../storage/sessionMeta";
import { sessionFromMeta } from "../storage/sessionFromMeta";
import { loadTranscript } from "../storage/sessionTranscripts";
import { finalizeStalledTurns } from "../sessions/finalizeStalledTurns";
import type { SessionState } from "../sessions/SessionState";
import type { SessionPersistence } from "../sessions/SessionPersistence";

/** Re-open a closed-but-on-disk session onto the rail. */
export async function reopenSession(
  state: SessionState,
  persistence: SessionPersistence,
  sessionId: string,
): Promise<Session | null> {
  const meta = await loadSessionMeta(sessionId);
  if (!meta) return null;
  const loaded = await loadTranscript(sessionId);
  const items = finalizeStalledTurns(loaded);
  const session = sessionFromMeta(sessionId, meta);
  // Closing a session ended its snooze; its meta file may still hold it.
  delete session.snooze;
  state.prependSession(session);
  state.transcripts.set(sessionId, items);
  state.hydrated.add(sessionId);
  state.refreshPullRequests(sessionId);
  if (items !== loaded) persistence.queuePersist();
  return session;
}
