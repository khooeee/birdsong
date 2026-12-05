import { memo } from "react";
import type { TranscriptTurn } from "../../../shared/transcript";
import { TranscriptMessage } from "./TranscriptMessage";
import type { MessageSession } from "./useMessageSession";

/** What the user said by voice on the prompt's card, then what voice said back; the agent never saw either. */
export const VoiceTurn = memo(function VoiceTurn({ session, turn }: { session: MessageSession; turn: TranscriptTurn }) {
  return (
    <div className={`session-turn voice-turn${turn.user ? " heard" : ""}`} data-turn-id={turn.id}>
      {turn.user ? <TranscriptMessage session={session} item={turn.user} label="voice" /> : null}
      {turn.assistant ? <TranscriptMessage session={session} item={turn.assistant} label="voice reply" /> : null}
    </div>
  );
});
