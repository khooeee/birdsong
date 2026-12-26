import { CHECKS_AND_COMMENTS_ROUNDS } from "../../shared/checksAndCommentsRounds";
import { errorMessage } from "../../shared/errorMessage";
import { githubPullRequest } from "../../shared/githubPullRequest";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import { addSessionNotice } from "./addSessionNotice";
import { checksAndCommentsProblems } from "./checksAndCommentsProblems";
import { checksAndCommentsPrompt } from "./checksAndCommentsPrompt";
import type { ManagedSession } from "./ManagedSession";
import { promptSession } from "./promptSession";
import type { ReviewThread } from "./readUnresolvedReviewThreads";
import type { SessionDeps } from "./SessionDeps";
import type { SessionFinishWatches } from "./SessionFinishWatches";
import type { SnoozeEnd } from "./snoozeEndedNotice";
import { snoozeLink } from "./snoozeLink";

type Watch = Extract<SessionSnooze, { kind: "pullRequest" }>;
/** A finished read from `readPullRequestChecksAndComments`. */
type Status = { result: string; threads?: ReviewThread[] };

type Host = {
  isPending: (session: ManagedSession, snooze: SessionSnooze) => boolean;
  end: (session: ManagedSession, snooze: Watch, end: SnoozeEnd) => void;
  /** Polls the PR's checks again, after a fix round. */
  watchChecks: (snooze: Watch) => void;
  recheck: () => void;
};

/**
 * Runs `checksAndComments` snoozes. When checks finish, the session wakes if they passed with no unresolved review
 * threads. Otherwise the agent is prompted to fix them, and once its turn ends the snooze waits for checks again. The
 * session stays in Snoozed throughout. It wakes when the PR is clean, merges or closes, a fix turn is stopped or fails,
 * or the last round is spent.
 */
export class ChecksAndCommentsLoop {
  /** Snoozes whose fix prompt is still on its way to an agent that may be starting. */
  private readonly sending = new WeakSet<Watch>();

  constructor(
    private readonly deps: SessionDeps,
    private readonly finishes: SessionFinishWatches,
    private readonly host: Host,
  ) {}

  /** Checks finished: wake the session, or start the next fix round. */
  checksFinished(session: ManagedSession, snooze: Watch, label: string, { result, threads = [] }: Status): void {
    if (snooze.fixing) return;
    if (result === "merged" || result === "closed") {
      return this.host.end(session, snooze, { kind: "pullRequest", label, result, condition: snooze.condition });
    }
    const failed = result === "failed";
    if (!failed && !threads.length) {
      return this.host.end(session, snooze, { kind: "checksAndComments", label, result: "resolved" });
    }
    const round = (snooze.round ?? 0) + 1;
    if (round > CHECKS_AND_COMMENTS_ROUNDS) {
      const open = threads.length;
      return this.host.end(session, snooze, { kind: "checksAndComments", label, result: "unresolved", open, failed });
    }
    void this.fix(session, snooze, label, round, failed, threads);
  }

  /**
   * While the agent fixes the PR. Once its turn has stayed ended, checks are watched again, or the session wakes if
   * the turn was stopped or failed. Returns when to look again, or why the snooze ends.
   */
  look(session: ManagedSession, snooze: Watch, now: number): { nextAt: number } | { end: SnoozeEnd } {
    if (this.sending.has(snooze)) return { nextAt: Infinity };
    const look = this.finishes.look(snooze, session.id, now);
    if ("nextAt" in look) return look;
    if (look.finish === "stopped" || look.finish === "failed") {
      const label = githubPullRequest(snooze.url)?.label ?? snooze.url;
      return { end: { kind: "checksAndComments", label, result: look.finish } };
    }
    if (look.finish === "finished") {
      delete snooze.fixing;
      this.save();
      this.host.watchChecks(snooze);
      this.host.recheck();
    }
    return { nextAt: Infinity };
  }

  private async fix(
    session: ManagedSession, snooze: Watch, label: string, round: number, failed: boolean, threads: ReviewThread[],
  ): Promise<void> {
    snooze.round = round;
    snooze.fixing = true;
    this.sending.add(snooze);
    this.save();
    try {
      const problems = checksAndCommentsProblems(threads.length, failed);
      const notice = `🔁 Round ${round} of ${CHECKS_AND_COMMENTS_ROUNDS}: asking the agent to fix ${problems} on ${label}`;
      await addSessionNotice(this.deps, session.id, notice, { report: "none", link: snoozeLink(snooze) });
      if (!this.host.isPending(session, snooze)) return;
      const prompt = checksAndCommentsPrompt(snooze.url, round, failed, threads);
      await promptSession(this.deps, session.id, prompt, { queue: true });
    } catch (error) {
      if (!this.host.isPending(session, snooze)) return;
      this.host.end(session, snooze, { kind: "checksAndComments", label, result: "error", error: errorMessage(error) });
    } finally {
      this.sending.delete(snooze);
      this.host.recheck();
    }
  }

  private save(): void {
    this.deps.state.emitSessions();
    this.deps.persistence.queuePersist();
  }
}
