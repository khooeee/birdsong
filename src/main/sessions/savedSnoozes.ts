import { githubPullRequest } from "../../shared/githubPullRequest";
import type { PersistedState } from "../../shared/persistedState";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import { cleanSnoozePrompts } from "./cleanSnoozePrompts";
import { newSnoozeId } from "./newSnoozeId";

function savedSnooze(raw: unknown): SessionSnooze | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const { id, until, pullRequest, prompts } = raw as Record<string, unknown>;
  const watch = pullRequest && typeof pullRequest === "object" ? pullRequest as Record<string, unknown> : undefined;
  const pr = githubPullRequest(watch?.url);
  const snoozeId = typeof id === "string" && id ? id : newSnoozeId();
  let snooze: SessionSnooze;
  if (pr) snooze = { id: snoozeId, pullRequest: { url: pr.url, condition: watch?.condition === "approval" ? "approval" : "checks" } };
  else if (typeof until === "number" && Number.isFinite(new Date(until).getTime())) snooze = { id: snoozeId, until };
  else return undefined;
  try {
    const wakePrompts = cleanSnoozePrompts(prompts, snooze.pullRequest?.condition ?? "time");
    if (wakePrompts) snooze.prompts = wakePrompts;
  } catch {
    // A damaged entry only loses its prompts; the snooze still wakes the session.
  }
  return snooze;
}

/** Older builds saved one snooze per session across three maps. */
function legacySnooze(saved: PersistedState, id: string): unknown[] {
  const pullRequest = saved.snoozedPullRequests?.[id];
  const until = saved.snoozedUntil?.[id];
  if (!pullRequest && until === undefined) return [];
  return [{ ...(pullRequest ? { pullRequest } : { until }), prompts: saved.snoozePrompts?.[id] }];
}

/** A session's saved snoozes, without damaged ones; undefined when none remain. */
export function savedSnoozes(saved: PersistedState, id: string): SessionSnooze[] | undefined {
  const entries = saved.snoozes?.[id];
  const raw = Array.isArray(entries) ? entries : legacySnooze(saved, id);
  const snoozes = raw.flatMap((entry) => savedSnooze(entry) ?? []);
  return snoozes.length ? snoozes : undefined;
}
