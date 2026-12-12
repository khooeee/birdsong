import { PULL_REQUEST_TYPES } from "../../shared/pullRequestTypes";
import { githubPullRequest } from "../../shared/githubPullRequest";
import type { PullRequestSnooze } from "../../shared/pullRequestSnooze";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import { sessionTitleLine } from "../../shared/sessionTitleLine";
import { snoozeGroupName } from "../../shared/snoozeGroupName";
import { cleanSnoozePrompt } from "../sessions/cleanSnoozePrompt";

function readTrigger(fields: Record<string, unknown>): SessionSnooze | undefined {
  const { kind, until, url, condition, sessionId, title } = fields;
  if (kind === "time") {
    return typeof until === "number" && Number.isFinite(new Date(until).getTime()) ? { kind, until } : undefined;
  }
  if (kind === "pullRequest") {
    const pr = githubPullRequest(url);
    // A PR saved before conditions existed always watched checks.
    const watched = condition ?? "checks";
    if (typeof watched !== "string" || !Object.hasOwn(PULL_REQUEST_TYPES, watched)) return undefined;
    return pr && { kind, url: pr.url, condition: watched as PullRequestSnooze["condition"] };
  }
  if (kind === "session" && typeof sessionId === "string" && sessionId) {
    return { kind, sessionId, title: sessionTitleLine(typeof title === "string" ? title : "") };
  }
  if (kind === "manual") {
    const group = snoozeGroupName(fields.group);
    if (group) return { kind, group };
  }
  return undefined;
}

/** A saved snooze, or undefined when it is missing or damaged. A damaged prompt is dropped; the snooze still wakes. */
export function readSessionSnooze(raw: unknown): SessionSnooze | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const fields = raw as Record<string, unknown>;
  const snooze = readTrigger(fields);
  if (!snooze || snooze.kind === "manual") return snooze;
  try {
    const prompt = cleanSnoozePrompt(fields.prompt);
    if (prompt) snooze.prompt = prompt;
  } catch {
    // Only the prompt is lost.
  }
  return snooze;
}
