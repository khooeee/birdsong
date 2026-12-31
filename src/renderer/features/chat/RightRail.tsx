import { memo, useMemo, type RefObject } from "react";
import type { Session } from "../../../shared/session";
import type { TranscriptTurn } from "../../../shared/transcript";
import { BackgroundTaskHeading } from "../backgroundTasks/BackgroundTaskHeading";
import { BackgroundTaskOutput } from "../backgroundTasks/BackgroundTaskOutput";
import { SubagentRailHeading } from "../subagents/SubagentRailHeading";
import { RightRailLayout } from "./RightRailLayout";
import type { RightRailView } from "./RightRailView";
import { TurnDetail } from "./TurnDetail";
import { useMessageSession } from "./useMessageSession";
import { useFlashRightRailFocus } from "./useFlashRightRailFocus";
import { useRightRailScroll } from "./useRightRailScroll";
import { useShowRightRail } from "./useShowRightRail";

const NO_TURNS: TranscriptTurn[] = [];

/** Scrollable right rail: one turn in full (Turn Details), a subagent's whole transcript, or a background task's output. */
export const RightRail = memo(function RightRail({
  session,
  turn,
  subagent,
  backgroundTask,
  forkable,
  scrollRef,
  focusEventId,
  focusKey,
  onClose,
}: {
  /** The chat this rail belongs to; it keeps its own width and scroll. */
  session: Session;
  turn: TranscriptTurn | null;
  subagent: RightRailView["subagent"];
  backgroundTask: RightRailView["backgroundTask"];
  forkable?: boolean;
  scrollRef: RefObject<HTMLDivElement | null>;
  focusEventId?: string;
  focusKey: number;
  onClose: () => void;
}) {
  const messageSession = useMessageSession(session);
  const turns = useMemo(
    () => subagent?.turns ?? (turn ? [turn] : NO_TURNS),
    [subagent?.turns, turn],
  );
  const firstTurnId = turns[0]?.id;
  const label = backgroundTask ? "Background Task" : subagent ? "Subagent" : "Turn Details";
  const userLabel = subagent ? "prompt" : undefined;

  // Width first: restoring the scroll offset needs the tab's own width (and so its line wrapping).
  useShowRightRail(session.id);
  useRightRailScroll(session.id, focusEventId, focusKey, scrollRef);
  useFlashRightRailFocus(session.id, focusEventId, focusKey, firstTurnId, scrollRef);

  return (
    <RightRailLayout
      label={label}
      heading={
        backgroundTask ? <BackgroundTaskHeading task={backgroundTask} />
          : subagent ? <SubagentRailHeading subagent={subagent} /> : undefined
      }
      scrollRef={scrollRef}
      onClose={onClose}
    >
      {backgroundTask ? (
        <BackgroundTaskOutput key={`${session.id}:${backgroundTask.id}`} sessionId={session.id} task={backgroundTask} />
      ) : null}
      {subagent && turns.length === 0 ? (
        <div className="subagent-rail-empty">
          {subagent.loading ? "Loading…" : "No transcript was saved for this subagent."}
        </div>
      ) : null}
      {turns.map((entry) => (
        <TurnDetail
          key={entry.id}
          session={messageSession}
          turn={entry}
          userLabel={userLabel}
          forkable={forkable}
        />
      ))}
    </RightRailLayout>
  );
});
