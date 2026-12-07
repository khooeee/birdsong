import { turnPullRequestUrls } from "../../shared/turnPullRequestUrls";
import type { TranscriptTurn } from "../../shared/transcript";
import type { SessionState } from "./SessionState";

/** Upsert a streamed turn into the transcript and notify the renderer. */
export function recordTurn(state: SessionState, sessionId: string, turn: TranscriptTurn): void {
  if (!state.sessions.has(sessionId)) return;
  const list = state.transcripts.get(sessionId) ?? [];
  const idx = list.findIndex((entry) => entry.id === turn.id);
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
