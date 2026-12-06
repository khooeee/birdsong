import type { TranscriptItem, TranscriptTurn } from "./transcript";

export function findTranscriptMessage(turn: TranscriptTurn | undefined, eventId: string): TranscriptItem | undefined {
  if (turn?.user?.id === eventId) return turn.user;
  if (turn?.assistant?.id === eventId) return turn.assistant;
  return turn?.events.find((event) => event.id === eventId);
}
