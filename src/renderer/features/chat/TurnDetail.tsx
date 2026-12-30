import { memo } from "react";
import type { TranscriptTurn } from "../../../shared/transcript";
import { ThinkingIndicator } from "./ThinkingIndicator";
import { StoppedMessage } from "./StoppedMessage";
import { TranscriptMessage } from "./TranscriptMessage";
import { TurnEvents } from "./TurnEvents";
import type { MessageSession } from "./useMessageSession";

/** Full turn body for the right rail: user → events → assistant (no expand/collapse). */
export const TurnDetail = memo(function TurnDetail({
  session,
  turn,
  userLabel,
  forkable,
}: {
  session: MessageSession;
  turn: TranscriptTurn;
  /** Pill text for the opening message (a subagent's comes from the agent, not the user). */
  userLabel?: string;
  /** Subagent transcripts are read-only. */
  forkable?: boolean;
}) {
  const running = turn.status === "running" && !turn.user?.queued;

  return (
    <div className="session-turn" data-turn-id={turn.id}>
      {turn.user ? <TranscriptMessage session={session} item={turn.user} label={userLabel} forkable={forkable} /> : null}
      <TurnEvents session={session} events={turn.events} />
      {running && turn.assistant ? (
        <TranscriptMessage session={session} item={turn.assistant} />
      ) : null}
      {running ? <ThinkingIndicator /> : null}
      {!running && turn.assistant ? (
        <TranscriptMessage
          session={session}
          item={turn.assistant}
          extraFileChanges={turn.fileChanges}
          forkable={forkable}
        />
      ) : null}
      {!running && !turn.assistant && turn.status === "stopped" ? (
        <StoppedMessage turnId={turn.id} text={turn.user?.unsent} />
      ) : null}
    </div>
  );
});
