import type { SessionSnooze } from "../../../shared/sessionSnooze";
import { snoozeLabel } from "./snoozeLabel";

/** A snoozed row's line: the soonest timed snooze, else the first PR watch, and how many more are pending. */
export function snoozeRowDetail(snoozes: SessionSnooze[] | undefined): string | undefined {
  if (!snoozes?.length) return undefined;
  const timed = snoozes.filter((snooze) => snooze.until !== undefined);
  const next = timed.length ? timed.reduce((a, b) => (b.until! < a.until! ? b : a)) : snoozes[0]!;
  return snoozes.length > 1 ? `${snoozeLabel(next)} · +${snoozes.length - 1} more` : snoozeLabel(next);
}
