import type { CronInput } from "../../../shared/cronInput";
import { nextCronRun } from "../../../shared/nextCronRun";
import { parseCronExpression } from "../../../shared/parseCronExpression";

interface CronListRow {
  cron: CronInput;
  /** Position in crons.json, which edits are saved by. */
  index: number;
  /** Null for a disabled cron, and for a schedule that never comes or can't be read. */
  nextRun: Date | null;
}

/** Soonest run first, then enabled crons with no upcoming run, then disabled ones. Ties keep the saved order. */
export function sortCronsByNextRun(crons: CronInput[], now: Date): CronListRow[] {
  return crons
    .map((cron, index) => ({ cron, index, nextRun: cron.enabled === true ? findNextRun(cron.cron, now) : null }))
    .sort((a, b) => group(a) - group(b) || (a.nextRun?.getTime() ?? 0) - (b.nextRun?.getTime() ?? 0));
}

function group({ cron, nextRun }: CronListRow): number {
  if (nextRun) return 0;
  return cron.enabled === true ? 1 : 2;
}

/** A hand-edited crons.json can hold a bad schedule; the list shows that error above the cards. */
function findNextRun(expression: string, now: Date): Date | null {
  try {
    return nextCronRun(parseCronExpression(expression), now);
  } catch {
    return null;
  }
}
