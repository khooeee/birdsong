/** How much space history takes, and what a pair of limits would remove from it. */
export type HistoryStatus = {
  bytes: number;
  sessions: number;
  /** When the least recently used session was last used; null without sessions. */
  oldestUsedAt: number | null;
  removes: { sessions: number; bytes: number };
  /** Sessions that always stay take more than the size limit on their own. */
  staysOverLimit: boolean;
};
