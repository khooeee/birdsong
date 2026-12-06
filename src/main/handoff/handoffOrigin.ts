import { isHandoffTurn } from "../../shared/isHandoffTurn";
import type { TranscriptItem, TranscriptTurn } from "../../shared/transcript";

type HandoffFrom = NonNullable<TranscriptItem["handoffFrom"]>;

function holds(turn: TranscriptTurn, eventId: string): boolean {
  return turn.user?.id === eventId || turn.assistant?.id === eventId || turn.events.some((event) => event.id === eventId);
}

/**
 * The earlier agent session that wrote `eventId`, when Continue with has since moved the session to another
 * agent; null when the current agent wrote it. The first switch after the event names who worked before it.
 */
export function handoffOrigin(turns: TranscriptTurn[], eventId: string): HandoffFrom | null {
  const index = turns.findIndex((turn) => holds(turn, eventId));
  if (index < 0) return null;
  const next = turns.slice(index + 1).find(isHandoffTurn);
  return next?.user.handoffFrom ?? null;
}
