import { memo } from "react";
import type { TranscriptTurn } from "../../../shared/transcript";
import { TranscriptMessage } from "./TranscriptMessage";
import type { MessageSession } from "./useMessageSession";

function endingLabel(turn: TranscriptTurn): string {
  if (turn.status === "running") return "running";
  if (turn.status === "stopped") return "stopped";
  return `exit ${turn.assistant?.exitCode ?? "?"}`;
}

/** A `!` command the user ran on the Mac: the command on the prompt's card, then its output and how it ended. */
export const ShellTurn = memo(function ShellTurn({ session, turn }: { session: MessageSession; turn: TranscriptTurn }) {
  return (
    <div className="session-turn shell-turn" data-turn-id={turn.id}>
      {turn.user ? <TranscriptMessage session={session} item={turn.user} label="shell" /> : null}
      {turn.assistant ? <TranscriptMessage session={session} item={turn.assistant} label={endingLabel(turn)} /> : null}
    </div>
  );
});
