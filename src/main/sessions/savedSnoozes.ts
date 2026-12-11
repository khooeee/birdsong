import { githubPullRequest } from "../../shared/githubPullRequest";
import type { PersistedState } from "../../shared/persistedState";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import { cleanSnoozePrompt } from "./cleanSnoozePrompt";
import { newSnoozeId } from "./newSnoozeId";
import { sessionTitleLine } from "../../shared/sessionTitleLine";

function savedSnooze(raw: unknown): SessionSnooze | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const { id, until, pullRequest, afterSession, prompt } = raw as Record<string, unknown>;
  const watch = pullRequest && typeof pullRequest === "object" ? pullRequest as Record<string, unknown> : undefined;
  const pr = githubPullRequest(watch?.url);
  const after = afterSession && typeof afterSession === "object" ? afterSession as Record<string, unknown> : undefined;
  const snoozeId = typeof id === "string" && id ? id : newSnoozeId();
  let snooze: SessionSnooze;
  const condition = watch?.condition;
  if (pr) {
    snooze = {
      id: snoozeId,
      pullRequest: { url: pr.url, condition: condition === "approval" || condition === "merge" || condition === "commitStatus" ? condition : "checks" },
    };
  }
  else if (typeof after?.sessionId === "string" && after.sessionId) {
    const title = typeof after.title === "string" ? sessionTitleLine(after.title) : sessionTitleLine("");
    snooze = { id: snoozeId, afterSession: { sessionId: after.sessionId, title } };
  } else if (typeof until === "number" && Number.isFinite(new Date(until).getTime())) snooze = { id: snoozeId, until };
  else return undefined;
  try {
    const wakePrompt = cleanSnoozePrompt(prompt);
    if (wakePrompt) snooze.prompt = wakePrompt;
  } catch {
    // A damaged entry only loses its prompt; the snooze still wakes the session.
  }
  return snooze;
}

/** A session's saved snoozes, without damaged ones; undefined when none remain. */
export function savedSnoozes(saved: PersistedState, id: string): SessionSnooze[] | undefined {
  const entries = saved.snoozes?.[id];
  if (!Array.isArray(entries)) return undefined;
  const snoozes = entries.flatMap((entry) => savedSnooze(entry) ?? []);
  return snoozes.length ? snoozes : undefined;
}
