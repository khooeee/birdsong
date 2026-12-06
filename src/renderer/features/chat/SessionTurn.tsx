import { memo, useMemo } from "react";
import { isNoticeTurn } from "../../../shared/isNoticeTurn";
import { isHandoffTurn } from "../../../shared/isHandoffTurn";
import { isShellTurn } from "../../../shared/isShellTurn";
import { isVoiceTurn } from "../../../shared/isVoiceTurn";
import type { TranscriptTurn } from "../../../shared/transcript";
import { NoticeTurn } from "./NoticeTurn";
import { PlanBuildButton } from "./PlanBuildButton";
import { steerEvents } from "./steerEvents";
import { HandoffTurn } from "./HandoffTurn";
import { ShellTurn } from "./ShellTurn";
import { ThinkingIndicator } from "./ThinkingIndicator";
import { StoppedMessage } from "./StoppedMessage";
import { VoiceTurn } from "./VoiceTurn";
import { TranscriptMessage } from "./TranscriptMessage";
import { TurnEvents } from "./TurnEvents";
import { SubagentChips } from "../subagents/SubagentChips";
import { subagentRows } from "../subagents/subagentRows";
import { turnImages } from "../images/turnImages";
import type { MessageSession } from "./useMessageSession";
import { useTurnRailOpeners } from "./useTurnRailOpeners";

/**
 * Compact session turn: user + steers + subagents + assistant. Other mid-turn events live in the right
 * rail. Shell commands, voice exchanges, notices and handoffs show their own blocks.
 */
export const SessionTurn = memo(function SessionTurn({
  session,
  turn,
  forkable,
  onBuild,
  onOpenRightRail,
}: {
  session: MessageSession;
  turn: TranscriptTurn;
  forkable: boolean;
  onBuild?: (eventId: string) => Promise<void>;
  onOpenRightRail: (turnId: string, focusEventId?: string) => void;
}) {
  const running = turn.status === "running" && !turn.user?.queued;
  const { openUser, openLatest, openAssistant } = useTurnRailOpeners(turn, onOpenRightRail);
  const steers = useMemo(() => steerEvents(turn.events), [turn.events]);
  const subagents = useMemo(() => subagentRows(turn.events), [turn.events]);
  // The agent's reply often refers to an image a tool returned; show it with the reply.
  const images = useMemo(() => turnImages(turn.events), [turn.events]);

  if (isShellTurn(turn)) return <ShellTurn session={session} turn={turn} />;
  if (isVoiceTurn(turn)) return <VoiceTurn session={session} turn={turn} />;
  if (isNoticeTurn(turn)) return <NoticeTurn turn={turn} />;
  if (isHandoffTurn(turn)) return <HandoffTurn turn={turn} />;

  return (
    <div className="session-turn" data-turn-id={turn.id}>
      {turn.user ? (
        <TranscriptMessage session={session} item={turn.user} bookmarkTurnId={turn.id}
          onToggleDetails={openUser} forkable={forkable} />
      ) : null}
      <TurnEvents session={session} events={steers} bookmarkTurnId={turn.id} />
      <SubagentChips sessionId={session.id} rows={subagents} />
      {running ? <ThinkingIndicator onActivate={openLatest} /> : null}
      {!running && turn.assistant ? (
        <TranscriptMessage
          session={session}
          item={turn.assistant}
          bookmarkTurnId={turn.status !== "running" ? turn.id : undefined}
          onToggleDetails={openAssistant}
          extraFileChanges={turn.fileChanges}
          extraImages={images}
          planAction={turn.assistant.planAgentSessionId ? (
            <PlanBuildButton eventId={turn.assistant.id} onBuild={onBuild} />
          ) : undefined}
          forkable={forkable}
        />
      ) : null}
      {!turn.user && !running && !turn.assistant ? (
        <button type="button" className="message" onClick={openLatest}>
          {turn.status === "stopped" ? "Claude stopped" : "Claude turn details"}
        </button>
      ) : null}
      {turn.user && !running && !turn.assistant && turn.status === "stopped" ? (
        <StoppedMessage turnId={turn.id} />
      ) : null}
    </div>
  );
});
