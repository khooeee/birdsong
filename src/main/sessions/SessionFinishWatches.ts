import type { SessionSnooze } from "../../shared/sessionSnooze";
import { sessionTitleLine } from "../../shared/sessionTitleLine";
import { onPossibleTurnEnd } from "./onPossibleTurnEnd";
import { readSessionFinish } from "./readSessionFinish";
import type { SessionFinish } from "./SessionFinish";
import type { SessionState } from "./SessionState";
import type { SnoozeEnd } from "./snoozeEndedNotice";

/**
 * How long a watched session must stay done, so the gap before a queued prompt or a usage-limit resume opens its
 * turn doesn't end the snooze.
 */
const SETTLE_MS = 3_000;

type Look = { finish: SessionFinish } | { nextAt: number };

/**
 * Watches the sessions that snoozes wait on. Session events call `recheck` instead of polling; a snooze ends once its
 * session has stayed done for a moment.
 */
export class SessionFinishWatches {
  private doneSince = new WeakMap<SessionSnooze, number>();
  private unsubscribe: (() => void) | undefined;

  constructor(private readonly state: SessionState, private readonly recheck: () => void) {}

  start(): void {
    this.unsubscribe ??= this.state.listeners.subscribe(onPossibleTurnEnd(this.recheck));
  }

  stop(): void {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  /** How the watched session ended, read at once, as when setting the snooze; undefined while it works. */
  read(sessionId: string): SessionFinish | undefined {
    return readSessionFinish(this.state, sessionId);
  }

  /**
   * How `sessionId` ended once it has stayed done, else when to look again; Infinity waits for an event. `snooze` is the
   * snooze waiting on it, which may be the session's own.
   */
  look(snooze: SessionSnooze, sessionId: string, now: number): Look {
    const finish = this.read(sessionId);
    if (!finish) {
      this.doneSince.delete(snooze);
      return { nextAt: Infinity };
    }
    const since = this.doneSince.get(snooze) ?? now;
    this.doneSince.set(snooze, since);
    return now - since >= SETTLE_MS ? { finish } : { nextAt: since + SETTLE_MS };
  }

  /** Why a snooze on another session ended, naming it by its title now, unless it was closed. */
  end(snooze: Extract<SessionSnooze, { kind: "session" }>, result: SessionFinish): SnoozeEnd {
    const watched = this.state.sessions.get(snooze.sessionId);
    return { kind: "session", title: watched ? sessionTitleLine(watched.title) : snooze.title, result };
  }
}
