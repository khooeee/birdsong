import type { TranscriptTurn } from "../../../shared/transcript";
import { steerEvents } from "./steerEvents";

/** Changes when a prompt, steer or reply arrives or a turn ends, but not as a reply streams. Null with no turns. */
export function newestMessageKey(turns: readonly TranscriptTurn[]): string | null {
  const last = turns.at(-1);
  if (!last) return null;
  // Queued prompts wait below the turn that is still replying.
  const active = turns.findLast((turn) => !turn.user?.queued) ?? last;
  return [last.id, active.id, steerEvents(active.events).length, active.assistant?.id ?? "", active.status].join(":");
}
