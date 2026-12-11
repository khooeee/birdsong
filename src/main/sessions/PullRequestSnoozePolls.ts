import { githubPullRequest } from "../../shared/githubPullRequest";
import type { PullRequestSnooze } from "../../shared/pullRequestSnooze";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import { readPullRequestApproval } from "./readPullRequestApproval";
import { readPullRequestChecks } from "./readPullRequestChecks";
import { readPullRequestCommitStatus } from "./readPullRequestCommitStatus";
import { readPullRequestMerge } from "./readPullRequestMerge";
import type { ManagedSession } from "./ManagedSession";

const CHECK_POLL_MS = 60_000;
const APPROVAL_POLL_MS = 5 * 60_000;
const EMPTY_CHECK_GRACE_MS = 5 * CHECK_POLL_MS;
type Poll = { nextAt: number; inFlight?: boolean; empty?: { head: string; since: number } };

function readPullRequestStatus({ url, condition }: PullRequestSnooze) {
  if (condition === "approval") return readPullRequestApproval(url);
  if (condition === "merge") return readPullRequestMerge(url);
  if (condition === "commitStatus") return readPullRequestCommitStatus(url);
  return readPullRequestChecks(url);
}

type PullRequestStatus = Awaited<ReturnType<typeof readPullRequestStatus>>;
type Finished = Exclude<PullRequestStatus["result"], "pending">;

/** Merges poll as often as checks, since the next step often waits on them. */
function pollInterval(watch: PullRequestSnooze): number {
  return watch.condition === "approval" ? APPROVAL_POLL_MS : CHECK_POLL_MS;
}

/**
 * Polls GitHub for pull request snoozes until each finishes. Snoozes on the same PR and condition share one request
 * per round. `isPending` says a snooze is still waiting; `onFinished` ends it; `recheck` runs the next round early.
 */
export class PullRequestSnoozePolls {
  private polls = new WeakMap<SessionSnooze, Poll>();

  constructor(
    private readonly isPending: (session: ManagedSession, snooze: SessionSnooze) => boolean,
    private readonly onFinished: (session: ManagedSession, snooze: SessionSnooze, label: string, result: Finished) => void,
    private readonly recheck: () => void,
  ) {}

  read(watch: PullRequestSnooze): Promise<PullRequestStatus> {
    return readPullRequestStatus(watch);
  }

  /** A new snooze. Once polling is ready, its first poll waits an interval: `settle` uses the status read to set it. */
  track(snooze: SessionSnooze, ready: boolean): void {
    if (snooze.pullRequest) this.polls.set(snooze, { nextAt: ready ? Date.now() + pollInterval(snooze.pullRequest) : 0 });
  }

  /** Ends a new snooze at once when the status read while setting it is already final. */
  settle(session: ManagedSession, snooze: SessionSnooze, status: PullRequestStatus, ready: boolean): void {
    const poll = this.polls.get(snooze);
    if (ready && poll && !poll.inFlight) this.observe(session, snooze, poll, status);
  }

  /** Polls a snooze when due and returns when it next needs a look. `force` polls now, as after the Mac wakes. */
  poll(
    session: ManagedSession, snooze: SessionSnooze, now: number,
    requests: Map<string, Promise<PullRequestStatus>>, force: boolean,
  ): number {
    const watch = snooze.pullRequest;
    if (!watch) return Infinity;
    const poll = this.polls.get(snooze) ?? { nextAt: 0 };
    // A request started before sleep may return an outdated review decision.
    if (force) poll.nextAt = 0;
    if (poll.nextAt > now) return poll.nextAt;
    const interval = pollInterval(watch);
    if (poll.inFlight) return now + interval;
    const nextAt = now + interval;
    poll.nextAt = nextAt;
    poll.inFlight = true;
    this.polls.set(snooze, poll);
    const key = `${watch.condition}:${watch.url}`;
    const request = requests.get(key) ?? readPullRequestStatus(watch);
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

  private observe(session: ManagedSession, snooze: SessionSnooze, poll: Poll, status: PullRequestStatus): void {
    if (!this.isPending(session, snooze)) return;
    if (status.result === "empty") {
      const now = Date.now();
      if (poll.empty?.head !== status.head) poll.empty = { head: status.head, since: now };
      if (now - poll.empty.since < EMPTY_CHECK_GRACE_MS) return;
    } else {
      delete poll.empty;
      if (status.result === "pending") return;
    }
    const pr = githubPullRequest(snooze.pullRequest?.url);
    if (pr) this.onFinished(session, snooze, pr.label, status.result);
  }
}
