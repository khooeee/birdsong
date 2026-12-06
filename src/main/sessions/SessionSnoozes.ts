import { powerMonitor } from "electron";
import { addSessionNotice } from "./addSessionNotice";
import { resolveSnoozeUntil } from "./resolveSnoozeUntil";
import { snoozeEndedNotice } from "./snoozeEndedNotice";
import { pinSessionInLists } from "../railLists/pinSessionInLists";
import { unpinSessionInLists } from "../railLists/unpinSessionInLists";
import type { SessionDeps } from "./SessionDeps";

/** Recheck the clock at least once a minute while anything is snoozed. */
const MAX_WAIT_MS = 60_000;

export class SessionSnoozes {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private running = false;

  constructor(private readonly deps: SessionDeps) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    powerMonitor.on("resume", this.check);
    this.check();
  }

  stop(): void {
    this.running = false;
    powerMonitor.off("resume", this.check);
    clearTimeout(this.timer);
    this.timer = undefined;
  }

  async snooze(sessionId: string, at: unknown, inMinutes?: number): Promise<number> {
    const { state, persistence } = this.deps;
    const session = state.sessions.get(sessionId);
    if (!session) throw new Error("Session not found");
    if (sessionId === state.homeId) throw new Error("Home stays pinned at the top.");
    if (session.snoozedUntil === undefined && !state.railLists.pinnedIds.includes(sessionId)) {
      throw new Error("Pin this session before snoozing it.");
    }
    const until = resolveSnoozeUntil(at, inMinutes).getTime();
    if (!Number.isFinite(until)) throw new Error("Choose a valid time to re-pin the session.");

    session.snoozedUntil = until;
    state.railLists = unpinSessionInLists(state.railLists, sessionId);
    state.emitSessions();
    this.check();
    await persistence.persist();
    return until;
  }

  private check = (): void => {
    if (!this.running) return;
    const { state, persistence } = this.deps;
    const now = Date.now();
    let next = Infinity;
    const repinned: { id: string; until: number }[] = [];
    for (const session of state.sessions.values()) {
      const until = session.snoozedUntil;
      if (until === undefined) continue;
      if (until > now) {
        next = Math.min(next, until);
        continue;
      }
      delete session.snoozedUntil;
      state.railLists = pinSessionInLists(state.railLists, session.id);
      repinned.push({ id: session.id, until });
    }
    if (repinned.length) {
      state.emitSessions();
      void persistence.persistStateFile().catch((error) => console.warn("[snooze] Could not save re-pinned sessions:", error));
    }
    // Each re-pinned session says why it is back, and alerts like a finished turn.
    for (const { id, until } of repinned) {
      const text = snoozeEndedNotice({ kind: "time", until }, new Date(now));
      void addSessionNotice(this.deps, id, text).catch((error) => console.warn("[snooze] Could not note the re-pin:", error));
    }
    clearTimeout(this.timer);
    this.timer = next === Infinity ? undefined : setTimeout(this.check, Math.min(MAX_WAIT_MS, next - now));
  };
}
