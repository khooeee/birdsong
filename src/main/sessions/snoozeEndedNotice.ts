import { githubIssue } from "../../shared/githubIssue";
import type { PullRequestSnooze } from "../../shared/pullRequestSnooze";
import { checksAndCommentsEndReason, type ChecksAndCommentsEnd } from "./checksAndCommentsEndReason";
import type { SessionFinish } from "./SessionFinish";

const pullRequestEnd = {
  passed: ["✅", "checks passed on"],
  failed: ["❌", "checks failed on"],
  empty: ["⏰", "no checks appeared on"],
  approved: ["✅", "PR approved"],
  closed: ["⏰", "PR closed"],
  merged: ["⏰", "PR merged"],
} as const;

const sessionEnd: Record<SessionFinish, readonly [string, string]> = {
  finished: ["✅", "finished"],
  stopped: ["⏰", "was stopped"],
  failed: ["❌", "failed"],
  closed: ["⏰", "was closed"],
};

/** Why a snooze ended. */
export type SnoozeEnd =
  | { kind: "time"; until: number }
  | { kind: "pullRequest"; label: string; result: keyof typeof pullRequestEnd; condition?: PullRequestSnooze["condition"] }
  | { kind: "session"; title: string; result: SessionFinish }
  | { kind: "manual"; group: string }
  /** `changes` reads like "comment by alice, labeled bug". */
  | { kind: "issue"; url: string; changes: string }
  | ChecksAndCommentsEnd;

/** The time the snooze was set for; the day too when it was not today, since a sleeping Mac re-pins late. */
function snoozeTimeLabel(until: number, now: Date): string {
  const at = new Date(until);
  const sameDay = at.toDateString() === now.toDateString();
  return at.toLocaleString(undefined, { weekday: sameDay ? undefined : "short", hour: "numeric", minute: "2-digit" });
}

function snoozeEndReason(end: SnoozeEnd, now: Date): readonly [string, string] {
  if (end.kind === "time") return ["⏰", snoozeTimeLabel(end.until, now)];
  if (end.kind === "session") return [sessionEnd[end.result][0], `${end.title} ${sessionEnd[end.result][1]}`];
  if (end.kind === "manual") return ["⏰", `woke ${end.group}`];
  if (end.kind === "checksAndComments") return checksAndCommentsEndReason(end);
  if (end.kind === "issue") return ["✅", `${githubIssue(end.url)?.label ?? end.url} changed: ${end.changes}`];
  if (end.kind === "pullRequest" && end.condition === "commitStatus") {
    if (end.result === "passed") return ["✅", `commit status succeeded on ${end.label}`];
    if (end.result === "failed") return ["❌", `commit status failed on ${end.label}`];
    if (end.result === "empty") return ["⏰", `no commit status on ${end.label}`];
  }
  const [icon, reason] = pullRequestEnd[end.result];
  // A merge is what a merge snooze waits for.
  return [end.condition === "merge" && end.result === "merged" ? "✅" : icon, `${reason} ${end.label}`];
}

/** The line a session gets when its snooze ends, saying why. */
export function snoozeEndedNotice(end: SnoozeEnd, now = new Date()): string {
  const [icon, reason] = snoozeEndReason(end, now);
  return `${icon} Back from snooze: ${reason}`;
}
