import { issueSnoozeLabel } from "../../shared/issueSnoozeLabel";
import { pullRequestSnoozeLabel } from "../../shared/pullRequestSnoozeLabel";
import type { Session } from "../../shared/session";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import { sessionTitleLine } from "../../shared/sessionTitleLine";

/**
 * Add display text for PRs and issues, and the latest title for watched sessions. Keep the saved title after a session
 * closes.
 */
export function withLiveSnoozeTitle(
  snooze: SessionSnooze | undefined, sessions: ReadonlyMap<string, Session>,
): SessionSnooze | undefined {
  if (snooze?.kind === "pullRequest") return { ...snooze, label: pullRequestSnoozeLabel(snooze) };
  if (snooze?.kind === "issue") return { ...snooze, label: issueSnoozeLabel(snooze) };
  if (snooze?.kind !== "session") return snooze;
  const watched = sessions.get(snooze.sessionId);
  const title = watched && sessionTitleLine(watched.title);
  return !title || title === snooze.title ? snooze : { ...snooze, title };
}
