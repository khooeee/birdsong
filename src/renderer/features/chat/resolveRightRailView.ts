import { forkSupportByTurn } from "./forkSupportByTurn";
import type { Session } from "../../../shared/session";
import type { TranscriptTurn } from "../../../shared/transcript";
import type { RightRailSelection } from "./nextRightRailSelection";
import type { RightRailView } from "./RightRailView";
import { resolveSubagentRailView } from "../subagents/resolveSubagentRailView";

/** Find the selected turn (or subagent, or background task) in the active session. */
export function resolveRightRailView({
  selection,
  activeSession,
  transcripts,
  subagentTranscripts,
  loadingSubagents,
}: {
  selection: RightRailSelection | null;
  activeSession: Session | null;
  transcripts: Record<string, TranscriptTurn[]>;
  subagentTranscripts: Record<string, TranscriptTurn[]>;
  loadingSubagents: ReadonlySet<string>;
}): RightRailView | null {
  if (!selection || !activeSession) return null;
  if (selection.subagentId) {
    return resolveSubagentRailView({
      selection,
      subagentId: selection.subagentId,
      session: activeSession,
      transcripts,
      subagentTranscripts,
      loadingSubagents,
    });
  }
  if (selection.backgroundTaskId) {
    const backgroundTask = activeSession.backgroundTasks?.find((task) => task.id === selection.backgroundTaskId);
    if (!backgroundTask) return null;
    const { focusEventId, focusKey } = selection;
    return { turn: null, subagent: null, backgroundTask, session: activeSession, focusEventId, focusKey };
  }
  const turns = transcripts[activeSession.id] ?? [];
  const turn = turns.find((entry) => entry.id === selection.turnId);
  if (!turn) return null;
  return {
    turn,
    subagent: null,
    backgroundTask: null,
    session: activeSession,
    forkable: forkSupportByTurn(turns).get(turn.id) ?? activeSession.supportsForkAtMessage,
    focusEventId: selection.focusEventId,
    focusKey: selection.focusKey,
  };
}
