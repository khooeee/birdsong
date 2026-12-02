/** A GitHub pull request linked to a session, with the state its rail row shows (persisted in session meta). */
export interface SessionPullRequest {
  url: string;
  number: number;
  state: "open" | "draft" | "merged" | "closed";
  /** Combined CI status of the head commit; absent when it has no checks. */
  checks?: "pending" | "passing" | "failing";
  /** Linked by a URL in the session title, so it goes when the title drops it. */
  fromTitle?: boolean;
}
