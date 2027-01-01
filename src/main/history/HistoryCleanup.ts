import * as path from "node:path";
import { formatBytes } from "../../shared/formatBytes";
import type { HistoryLimits } from "../../shared/historyLimits";
import type { HistoryStatus } from "../../shared/historyStatus";
import { DAY_MS } from "../../shared/timeUnits";
import { getAppSettings } from "../appSettings";
import { currentPlatform } from "../platform/currentPlatform";
import type { SessionDeps } from "../sessions/SessionDeps";
import type { SessionFind } from "../sessions/SessionFind";
import { softCloseSession } from "../sessions/softCloseSession";
import { imagesDir, sessionDir } from "../storage/userDataPaths";
import { historyKeepIds } from "./historyKeepIds";
import { planHistoryCleanup, type HistoryCleanupPlan } from "./planHistoryCleanup";
import { readHistory } from "./readHistory";

/** Moves old sessions to the Trash when history passes the limits in Settings: at launch, daily and when they change. */
export class HistoryCleanup {
  private timer: ReturnType<typeof setInterval> | null = null;
  private running: Promise<void> = Promise.resolve();
  private stopped = false;

  constructor(
    private readonly deps: SessionDeps,
    private readonly find: SessionFind,
  ) {}

  start(): void {
    this.run();
    this.timer = setInterval(() => this.run(), DAY_MS);
  }

  /** Resolves once the session being moved, if any, is done. */
  stop(): Promise<void> {
    this.stopped = true;
    if (this.timer) clearInterval(this.timer);
    return this.running;
  }

  /** Cleanups run one at a time, each with the limits saved by then. */
  run(): void {
    this.running = this.running.then(() => this.cleanUp()).catch((error) => {
      console.error("[history] Cleanup failed:", error);
    });
  }

  /** The space history takes now, and what `limits` would remove. */
  async check(limits: HistoryLimits): Promise<HistoryStatus> {
    const { plan, oldestUsedAt, sessionCount } = await this.plan(limits);
    return {
      bytes: plan.totalBytes,
      sessions: sessionCount,
      oldestUsedAt,
      removes: { sessions: plan.sessions.length, bytes: plan.freedBytes },
      staysOverLimit: plan.staysOverLimit,
    };
  }

  private async plan(limits: HistoryLimits) {
    const { state } = this.deps;
    let scan = await readHistory(false);
    let plan = planHistoryCleanup(scan, limits, historyKeepIds(state));
    if (plan.sessions.length) {
      // Only now is it worth reading every transcript for the images it shares with others.
      scan = await readHistory(true);
      plan = planHistoryCleanup(scan, limits, historyKeepIds(state));
    }
    const usedAt = scan.sessions.map((session) => session.usedAt);
    return {
      plan,
      sessionCount: scan.sessions.length,
      oldestUsedAt: usedAt.length ? usedAt.reduce((a, b) => Math.min(a, b)) : null,
    };
  }

  private async cleanUp(): Promise<void> {
    if (this.stopped) return;
    const { state, persistence } = this.deps;
    // Transcripts name the images they use, so save the latest ones before reading them.
    await persistence.persistUnsaved();
    const { plan } = await this.plan(getAppSettings());
    if (!plan.sessions.length) return;
    await this.closeListed(plan);
    const moved = await this.moveSessions(plan);
    if (!moved.size) return;
    const stayed = new Set(plan.sessions.filter(({ id }) => !moved.has(id)).flatMap(({ images }) => images));
    for (const name of plan.images) {
      if (stayed.has(name)) continue;
      await currentPlatform.get().trash(path.join(imagesDir(), name))
        .catch((error) => console.warn("[history] Could not move an image to the Trash:", error));
    }
    this.find.compact();
    const size = moved.size === plan.sessions.length ? ` (${formatBytes(plan.freedBytes)})` : "";
    state.send("session:removed", {
      message: `Moved ${moved.size.toLocaleString()} old ${moved.size === 1 ? "session" : "sessions"} to the Trash${size}.`,
    });
  }

  /** Returns the ids that reached the Trash; stops at the first that can't. */
  private async moveSessions({ sessions }: HistoryCleanupPlan): Promise<Set<string>> {
    const moved = new Set<string>();
    try {
      for (const { id } of sessions) {
        // Skip a session opened since the scan; it was just used.
        if (this.stopped || this.deps.state.sessions.has(id)) continue;
        await currentPlatform.get().trash(sessionDir(id));
        moved.add(id);
      }
    } catch (error) {
      console.error("[history] Could not move a session to the Trash:", error);
    }
    return moved;
  }

  /** Take the sessions off the list first, so nothing saves them again once their folders are gone. */
  private async closeListed({ sessions }: HistoryCleanupPlan): Promise<void> {
    const { state, persistence } = this.deps;
    const keep = historyKeepIds(state);
    const listed = sessions.filter(({ id }) => state.sessions.has(id) && !keep.has(id));
    for (const { id } of listed) await softCloseSession(this.deps, id);
    if (listed.length) state.emitSessions();
    // Waits for saves already under way.
    await persistence.persist();
  }
}
