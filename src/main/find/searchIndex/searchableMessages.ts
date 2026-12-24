import { isHandoffTurn } from "../../../shared/isHandoffTurn";
import type { TranscriptTurn } from "../../../shared/transcript";
import type { SearchableMessage } from "./SearchableMessage";

/** Every message Find in History searches in a transcript, in transcript order. */
export function searchableMessages(turns: TranscriptTurn[]): SearchableMessage[] {
  const messages: SearchableMessage[] = [];
  for (const turn of turns) {
    // A Continue with brief repeats the transcript above it.
    if (isHandoffTurn(turn)) continue;
    for (const item of [turn.user, ...turn.events, turn.assistant]) {
      if (!item) continue;
      // SQLite stores UTF-8, which has no lone surrogates. Replace them here so saved text compares equal.
      messages.push({ turnId: turn.id, eventId: item.id, role: item.role, at: item.at, text: item.text.toWellFormed() });
    }
  }
  return messages;
}
