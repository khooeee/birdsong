import type { HistoryLimits } from "../../shared/historyLimits";
import type { HistoryScan, HistorySession } from "./HistoryScan";

const GB = 1024 ** 3;
const ALWAYS_KEPT_MS = 30 * 24 * 60 * 60 * 1000;
/** A cleanup for size goes this far under the limit, so the next one isn't due right away. */
const SIZE_TARGET = 0.9;

export type HistoryCleanupPlan = {
  /** What to remove, least recently used first. */
  sessions: HistorySession[];
  /** Images only those sessions use. */
  images: string[];
  /** Space the history takes now, and how much of it the plan frees. */
  totalBytes: number;
  freedBytes: number;
  staysOverLimit: boolean;
};

function monthsBefore(now: number, months: number): number {
  const date = new Date(now);
  date.setMonth(date.getMonth() - months);
  return date.getTime();
}

/** Choose the sessions the limits remove: all past the age limit, then the least recently used until the size fits. */
export function planHistoryCleanup(
  { sessions, images, indexBytes }: HistoryScan,
  { historyMaxGb, historyMaxMonths }: HistoryLimits,
  keepIds: ReadonlySet<string>,
  now = Date.now(),
): HistoryCleanupPlan {
  const sessionBytes = sessions.reduce((total, { bytes }) => total + bytes, 0);
  const totalBytes = sessionBytes + indexBytes + images.values().reduce((total, bytes) => total + bytes, 0);
  // The index holds a copy of each session's text, so a session frees its share of it too.
  const indexShare = sessionBytes ? indexBytes / sessionBytes : 0;
  const imageUses = new Map<string, number>();
  for (const session of sessions) {
    for (const name of session.images) imageUses.set(name, (imageUses.get(name) ?? 0) + 1);
  }

  const maxBytes = historyMaxGb ? historyMaxGb * GB : Infinity;
  const expiredBefore = historyMaxMonths ? monthsBefore(now, historyMaxMonths) : -Infinity;
  const plan: HistoryCleanupPlan = { sessions: [], images: [], totalBytes, freedBytes: 0, staysOverLimit: false };
  const remove = (session: HistorySession) => {
    plan.sessions.push(session);
    plan.freedBytes += session.bytes * (1 + indexShare);
    for (const name of session.images) {
      const uses = imageUses.get(name)! - 1;
      imageUses.set(name, uses);
      const bytes = images.get(name);
      if (uses > 0 || bytes === undefined) continue;
      plan.images.push(name);
      plan.freedBytes += bytes;
    }
  };

  const removable = sessions
    .filter(({ id, kept, usedAt }) => !kept && !keepIds.has(id) && usedAt < now - ALWAYS_KEPT_MS)
    .sort((a, b) => a.usedAt - b.usedAt);
  const expired = removable.filter(({ usedAt }) => usedAt < expiredBefore);
  expired.forEach(remove);
  if (totalBytes - plan.freedBytes > maxBytes) {
    for (const session of removable.slice(expired.length)) {
      if (totalBytes - plan.freedBytes <= maxBytes * SIZE_TARGET) break;
      remove(session);
    }
  }
  plan.staysOverLimit = totalBytes - plan.freedBytes > maxBytes;
  return plan;
}
