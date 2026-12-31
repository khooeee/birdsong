import type { BackgroundTask } from "../../../shared/backgroundTask";
import type { Session } from "../../../shared/session";
import type { TranscriptTurn } from "../../../shared/transcript";
import type { SubagentRailInfo } from "../subagents/SubagentRailInfo";

/** What the right rail shows: one turn (Turn Details), one subagent's transcript or one background task's output. */
export type RightRailView = {
  turn: TranscriptTurn | null;
  subagent: (SubagentRailInfo & { turns: TranscriptTurn[]; loading: boolean }) | null;
  backgroundTask: BackgroundTask | null;
  session: Session;
  forkable?: boolean;
  focusEventId?: string;
  focusKey: number;
};
