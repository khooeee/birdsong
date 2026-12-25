import type { TranscriptRole } from "../../../shared/transcript";
import type { FindHitType } from "./findHitTypes";

const TYPES: Partial<Record<TranscriptRole, FindHitType>> = {
  user: "messages",
  assistant: "messages",
  voice: "messages",
  shell: "messages",
  thought: "thoughts",
};

/** Messages are what you and the agent said. Tools also covers the small notes between steps, such as "Auto-approved". */
export function typeOfFindHit(role: TranscriptRole): FindHitType {
  return TYPES[role] ?? "tools";
}
