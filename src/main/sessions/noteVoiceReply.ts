import { randomUUID } from "node:crypto";
import type { TranscriptItem, TranscriptTurn } from "../../shared/transcript";
import { recordTurn } from "./recordTurn";
import type { SessionDeps } from "./SessionDeps";

/** A reply's turn, and the earlier replies' text in that turn. */
type ReplySlot = { turnId: string; before: string };

/**
 * Record what a voice reply has said so far; the agent never sees it. A new reply joins `join` while that is still
 * the newest turn, after the replies already in it; anything else starts a turn. Pass the returned slot back as the
 * reply streams to replace its text there, even if other turns have arrived since.
 */
export async function noteVoiceReply(
  deps: SessionDeps,
  sessionId: string,
  text: string,
  place: ReplySlot | { join: string | null },
): Promise<ReplySlot | null> {
  const { state, hydration, persistence } = deps;
  if (!state.sessions.has(sessionId) || !(await hydration.ensure(sessionId))) return null;
  const turns = state.transcripts.get(sessionId) ?? [];
  const last = turns.at(-1);
  const isNew = "join" in place;
  const turn = isNew ? (last && last.id === place.join ? last : undefined) : turns.find((entry) => entry.id === place.turnId);
  const before = !turn ? "" : isNew ? (turn.assistant?.text ?? "") : place.before;
  const at = Date.now();
  const reply = before ? `${before}\n\n${text}` : text;
  const assistant: TranscriptItem = turn?.assistant ? { ...turn.assistant, text: reply } : { id: randomUUID(), role: "voice", text: reply, at };
  const next: TranscriptTurn = turn
    ? { ...turn, assistant }
    : { id: randomUUID(), at, user: null, assistant, events: [], fileChanges: [], status: "complete" };
  recordTurn(state, sessionId, next);
  persistence.queuePersist();
  return { turnId: next.id, before };
}
