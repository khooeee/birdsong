import { memo } from "react";
import type { TranscriptTurn } from "../../../shared/transcript";

/** A note Birdsong added to the session itself, such as a snooze ending, as a quiet line between turns. */
export const NoticeTurn = memo(function NoticeTurn({ turn }: { turn: TranscriptTurn }) {
  return (
    <div className="session-turn notice-turn" data-turn-id={turn.id}>
      <div className="message notice" data-event-id={turn.assistant?.id}>
        <div className="body">{turn.assistant?.text}</div>
      </div>
    </div>
  );
});
