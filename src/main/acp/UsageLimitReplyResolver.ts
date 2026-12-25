import type { TranscriptTurn } from "../../shared/transcript";
import type { UsageLimitResume } from "./UsageLimitResume";

/** Recognize a turn that ended normally with the agent's usage-limit notice as its reply. */
export type UsageLimitReplyResolver = (turn: TranscriptTurn) => UsageLimitResume | null;
