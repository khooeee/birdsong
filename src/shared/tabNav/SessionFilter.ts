/**
 * What the session rail shows: titles containing `query`, sessions with every one of `tags`, and only unread or
 * running sessions, counting background tasks, when `unreadOnly` is on.
 */
export interface SessionFilter {
  query: string;
  unreadOnly: boolean;
  tags: string[];
}
