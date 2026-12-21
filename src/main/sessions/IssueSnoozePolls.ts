import { githubIssue } from "../../shared/githubIssue";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import type { ManagedSession } from "./ManagedSession";
import { readIssueActivity } from "./readIssueActivity";

const POLL_MS = 60_000;
type Poll = { nextAt: number; inFlight?: boolean };
type Watch = Extract<SessionSnooze, { kind: "issue" }>;
type Activity = Awaited<ReturnType<typeof readIssueActivity>>;

/**
 * Polls GitHub for issue snoozes until each issue changes. Sessions waiting on the same issue since the same change
 * share one request per round. `isPending` says a snooze is still waiting; `onChanged` ends it with what changed;
 * `recheck` runs the next round early.
 */
export class IssueSnoozePolls {
  private polls = new WeakMap<Watch, Poll>();

  constructor(
    private readonly isPending: (session: ManagedSession, snooze: SessionSnooze) => boolean,
    private readonly onChanged: (session: ManagedSession, snooze: Watch, changes: string) => void,
    private readonly recheck: () => void,
  ) {}

  /**
   * A new snooze on the issue at `url`, waiting for changes after its latest one. Its first poll waits an interval.
   * `ensureUnchanged` throws when the session's snooze changed while reading GitHub.
   */
  async start(url: unknown, ensureUnchanged: () => void): Promise<Watch> {
    const issue = githubIssue(url);
    if (!issue) throw new Error("Enter a GitHub issue URL.");
    const { changedAt } = await readIssueActivity(issue.url);
    ensureUnchanged();
    const snooze = { kind: "issue", url: issue.url, seenAt: changedAt } as const;
    this.polls.set(snooze, { nextAt: Date.now() + POLL_MS });
    return snooze;
  }

  /** Polls a snooze when due and returns when it next needs a look. */
  poll(session: ManagedSession, snooze: Watch, now: number, requests: Map<string, Promise<Activity>>): number {
    const poll = this.polls.get(snooze) ?? { nextAt: 0 };
    if (poll.nextAt > now) return poll.nextAt;
    const nextAt = now + POLL_MS;
    if (poll.inFlight) return nextAt;
    poll.nextAt = nextAt;
    poll.inFlight = true;
    this.polls.set(snooze, poll);
    const key = `${snooze.url}@${snooze.seenAt}`;
    const request = requests.get(key) ?? readIssueActivity(snooze.url, snooze.seenAt);
    requests.set(key, request);
    void request.then(({ changes }) => {
      if (changes !== undefined && this.isPending(session, snooze)) this.onChanged(session, snooze, changes);
    }).catch((error) => {
      console.warn("[snooze] Could not check issue:", error);
    }).finally(() => {
      poll.inFlight = false;
      if (poll.nextAt <= Date.now()) this.recheck();
    });
    return nextAt;
  }
}
