/** What the session rail shows: titles containing `query`, and only unread sessions when `unreadOnly` is on. */
export interface SessionFilter {
  query: string;
  unreadOnly: boolean;
}
