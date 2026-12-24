import type { TranscriptRole } from "../../../shared/transcript";

/** One transcript message, as the search index stores it. */
export type SearchableMessage = {
  turnId: string;
  eventId: string;
  role: TranscriptRole;
  at: number;
  text: string;
};
