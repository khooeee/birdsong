import { githubPullRequest } from "../../shared/githubPullRequest";
import type { PullRequestSnooze } from "../../shared/pullRequestSnooze";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import { readPullRequestApproval } from "./readPullRequestApproval";
import { readPullRequestChecks } from "./readPullRequestChecks";
import { readPullRequestChecksAndComments } from "./readPullRequestChecksAndComments";
import { readPullRequestCommitStatus } from "./readPullRequestCommitStatus";
import { readPullRequestMerge } from "./readPullRequestMerge";
import type { ManagedSession } from "./ManagedSession";

const CHECK_POLL_MS = 60_000;
const APPROVAL_POLL_MS = 5 * 60_000;
const EMPTY_CHECK_GRACE_MS = 5 * CHECK_POLL_MS;
type Poll = { nextAt: number; inFlight?: boolean; empty?: { head: string; since: number } };
type Watch = Extract<SessionSnooze, { kind: "pullRequest" }>;

// Exhaustive so a new condition can never silently poll checks.
const readers = {
  checks: readPullRequestChecks,
  approval: readPullRequestApproval,
  merge: readPullRequestMerge,
  commitStatus: readPullRequestCommitStatus,
  checksAndComments: readPullRequestChecksAndComments,
} satisfies Record<PullRequestSnooze["condition"], (url: string) => Promise<unknown>>;

function readPullRequestStatus({ url, condition }: PullRequestSnooze) {
  return readers[condition](url);
}

type PullRequestStatus = Awaited<ReturnType<typeof readPullRequestStatus>>;
type Finished = PullRequestStatus & { result: Exclude<PullRequestStatus["result"], "pending"> };

/** Merges poll as often as checks, since the next step often waits on them. */
function pollInterval(watch: PullRequestSnooze): number {
  return watch.condition === "approval" ? APPROVAL_POLL_MS : CHECK_POLL_MS;
}

/**
 * Polls GitHub for pull request snoozes until each finishes. Sessions snoozed on the same PR and condition share one
 * request per round. `isPending` says a snooze is still waiting; `onFinished` ends it; `recheck` runs the next round early.
 */
export class PullRequestSnoozePolls {
  private polls = new WeakMap<Watch, Poll>();

  constructor(
    private readonly isPending: (session: ManagedSession, snooze: SessionSnooze) => boolean,
    private readonly onFinished: (session: ManagedSession, snooze: Watch, label: string, status: Finished) => void,
    private readonly recheck: () => void,
  ) {}

  read(watch: PullRequestSnooze): Promise<PullRequestStatus> {
    return readPullRequestStatus(watch);
  }

  /** A new snooze. Once polling is ready, its first poll waits an interval: `settle` uses the status read to set it. */
  track(snooze: Watch, ready: boolean): void {
    this.polls.set(snooze, { nextAt: ready ? Date.now() + pollInterval(snooze) : 0 });
  }

  /** Ends a new snooze at once when the status read while setting it is already final. */
  settle(session: ManagedSession, snooze: Watch, status: PullRequestStatus, ready: boolean): void {
    const poll = this.polls.get(snooze);
    if (ready && poll && !poll.inFlight) this.observe(session, snooze, poll, status);
  }

  /** Polls a snooze when due and returns when it next needs a look. `force` polls now, as after the Mac wakes. */
  poll(
    session: ManagedSession, snooze: Watch, now: number,
    requests: Map<string, Promise<PullRequestStatus>>, force: boolean,
  ): number {
    const poll = this.polls.get(snooze) ?? { nextAt: 0 };
    // A request started before sleep may return an outdated review decision.
    if (force) poll.nextAt = 0;
    if (poll.nextAt > now) return poll.nextAt;
    const interval = pollInterval(snooze);
    if (poll.inFlight) return now + interval;
    const nextAt = now + interval;
    poll.nextAt = nextAt;
    poll.inFlight = true;
    this.polls.set(snooze, poll);
    const key = `${snooze.condition}:${snooze.url}`;
    const request = requests.get(key) ?? readPullRequestStatus(snooze);
    requests.set(key, request);
    void request.then((status) => {
      if (poll.nextAt === nextAt) this.observe(session, snooze, poll, status);
    }).catch((error) => {
      delete poll.empty;
      console.warn("[snooze] Could not check pull request:", error);
    }).finally(() => {
      poll.inFlight = false;
      if (poll.nextAt <= Date.now()) this.recheck();
    });
    return nextAt;
  }

  private observe(session: ManagedSession, snooze: Watch, poll: Poll, status: PullRequestStatus): void {
    if (!this.isPending(session, snooze)) return;
    if (status.result === "empty") {
      const now = Date.now();
      if (poll.empty?.head !== status.head) poll.empty = { head: status.head, since: now };
      if (now - poll.empty.since < EMPTY_CHECK_GRACE_MS) return;
    } else {
      delete poll.empty;
      if (status.result === "pending") return;
    }
    const pr = githubPullRequest(snooze.url);
    if (pr) this.onFinished(session, snooze, pr.label, status as Finished);
  }
}
