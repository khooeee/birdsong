/** A saved message in one session's transcript. */
export interface MessageBookmark {
  turnId: string;
  eventId: string;
  role: "user" | "assistant";
  preview: string;
  at: number;
}
