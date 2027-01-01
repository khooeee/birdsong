import { memo, type RefObject, useEffect, useMemo } from "react";
import type { Session } from "../../../shared/session";
import type { TranscriptTurn } from "../../../shared/transcript";
import { onEditContextMenu } from "../copy/onEditContextMenu";
import { forkSupportByTurn } from "./forkSupportByTurn";
import { isFeedEvent } from "./isFeedEvent";
import { SandboxStart } from "./SandboxStart";
import { SendingMessage } from "./SendingMessage";
import { ThinkingIndicator } from "./ThinkingIndicator";
import { TranscriptPlaceholder } from "./TranscriptPlaceholder";
import { TranscriptTurns } from "./TranscriptTurns";
import { useFocusTranscriptEvent } from "./useFocusTranscriptEvent";
import { useMessageSession } from "./useMessageSession";
import { useSendingMessage } from "./useSendingMessage";

export const SessionTranscript = memo(function SessionTranscript({
  session,
  turns,
  loading,
  loadError,
  heldMessageId,
  focusEventId,
  focusTurnId,
  focusEventKey,
  chatRef,
  onOpenRightRail,
  onForceOpenRightRail,
}: {
  session: Session;
  turns: TranscriptTurn[];
  loading: boolean;
  loadError: string | null;
  heldMessageId: (sessionId: string) => string | undefined;
  focusEventId: string | null;
  focusTurnId: string | null;
  focusEventKey: number;
  chatRef: RefObject<HTMLDivElement | null>;
  onOpenRightRail: (turnId: string, focusEventId?: string) => void;
  onForceOpenRightRail: (turnId: string, focusEventId?: string) => void;
}) {
  const messageSession = useMessageSession(session);
  const sending = useSendingMessage(session.id, turns);
  const historicalForkSupport = useMemo(() => forkSupportByTurn(turns), [turns]);

  // User messages and final replies flash in the transcript; mid-turn events open Turn Details.
  const focusTurn = focusTurnId ? turns.find((turn) => turn.id === focusTurnId) : undefined;
  const focusInFeed = !!focusTurn && !!focusEventId && isFeedEvent(focusTurn, focusEventId);
  // Until the transcript arrives, there is no telling which of the two it is.
  const focusInDetails = !!focusTurn && !focusInFeed;

  useEffect(() => {
    if (focusTurnId && focusInDetails) onForceOpenRightRail(focusTurnId, focusEventId ?? undefined);
  }, [focusTurnId, focusEventId, focusEventKey, focusInDetails, onForceOpenRightRail]);

  useFocusTranscriptEvent(focusTurnId, focusInFeed ? focusEventId : null, focusEventKey, chatRef, turns);

  return (
    <>
      <div className="scroll" ref={chatRef} onContextMenu={onEditContextMenu}>
        <div className="transcript">
          {turns.length === 0 && session.status !== "connecting" && (
            <TranscriptPlaceholder loading={loading} loadError={loadError}
              running={session.status === "running" || !!sending} />
          )}
          <TranscriptTurns
            key={session.id}
            session={messageSession}
            turns={turns}
            forkSupport={historicalForkSupport}
            forkable={!!session.supportsForkAtMessage}
            focusTurnId={focusTurnId}
            heldMessageId={heldMessageId}
            onOpenRightRail={onOpenRightRail}
          />
          {sending && <SendingMessage session={messageSession} item={sending} />}
          {session.status === "connecting" && !session.sandbox && !sending && <ThinkingIndicator label="Creating session" />}
          {!loading && !sending && <SandboxStart session={session} turns={turns} />}
        </div>
      </div>
      <div className="scroll-fade" aria-hidden="true" />
    </>
  );
});
