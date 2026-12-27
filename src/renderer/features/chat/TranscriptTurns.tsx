import { useMemo, useState } from "react";
import { findTranscriptMessage } from "../../../shared/findTranscriptMessage";
import type { TranscriptTurn } from "../../../shared/transcript";
import { SessionTurn } from "./SessionTurn";
import { useDrawnTurns } from "./useDrawnTurns";
import type { MessageSession } from "./useMessageSession";

/** One session's turns, starting with those on screen. Key it by session, so each opens at its own place. */
export function TranscriptTurns({ session, turns, forkSupport, forkable, focusTurnId, heldMessageId, onOpenRightRail }: {
  session: MessageSession;
  turns: TranscriptTurn[];
  /** Turns an earlier agent handled; the rest use `forkable`. */
  forkSupport: ReadonlyMap<string, boolean>;
  forkable: boolean;
  focusTurnId: string | null;
  heldMessageId: (sessionId: string) => string | undefined;
  onOpenRightRail: (turnId: string, focusEventId?: string) => void;
}) {
  const [heldId] = useState(() => heldMessageId(session.id));
  const heldTurnId = useMemo(
    () => heldId && turns.find((turn) => findTranscriptMessage(turn, heldId))?.id,
    [heldId, turns],
  );
  const drawnTurns = useDrawnTurns(turns, focusTurnId ?? heldTurnId);

  return drawnTurns.map((turn) => (
    <SessionTurn
      key={turn.id}
      session={session}
      turn={turn}
      forkable={forkSupport.get(turn.id) ?? forkable}
      onOpenRightRail={onOpenRightRail}
    />
  ));
}
