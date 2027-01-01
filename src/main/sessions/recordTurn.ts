import { turnPullRequestUrls } from "../../shared/turnPullRequestUrls";
import { isUnsentTurn } from "../../shared/isUnsentTurn";
import type { TranscriptTurn } from "../../shared/transcript";
import type { SessionState } from "./SessionState";

/** Upsert a streamed turn into the transcript and notify the renderer. */
export function recordTurn(state: SessionState, sessionId: string, turn: TranscriptTurn): void {
  if (!state.sessions.has(sessionId)) return;
  const list = state.transcripts.get(sessionId) ?? [];
  const idx = list.findIndex((entry) => entry.id === turn.id);
  const unsentIdx = idx >= 0 || !turn.user ? -1
    : list.findIndex((entry) => isUnsentTurn(entry) && entry.user?.id === turn.user?.id);
  if (unsentIdx >= 0) {
    // A message that waited for its agent, or is tried again: its new turn takes the old one's place.
    state.transcripts.set(sessionId, list.with(unsentIdx, turn));
    state.pushTranscript(sessionId);
    return;
  }
  const previousUrls = turnPullRequestUrls(list[idx]);
  if (idx >= 0) list[idx] = turn;
  else list.push(turn);
  state.transcripts.set(sessionId, list);
  const urls = turnPullRequestUrls(turn);
  if (previousUrls.length !== urls.length || previousUrls.some((url, index) => url !== urls[index])) {
    if (state.refreshPullRequests(sessionId)) state.emitSessions();
  }
  state.send("transcript", { sessionId, turn });
}
