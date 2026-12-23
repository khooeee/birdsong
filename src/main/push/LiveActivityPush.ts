import type { SessionListPayload } from "../../shared/birdsongEvents";
import { clipText } from "../../shared/clipText";
import { errorMessage } from "../../shared/errorMessage";
import type { Session } from "../../shared/session";
import { getAppSettings } from "../appSettings";
import type { SessionManager } from "../sessions/SessionManager";
import { apnsJwt } from "./apnsJwt";
import { apnsKeyStore } from "./apnsKeyStore";
import { isDeadToken } from "./isDeadToken";
import type { LiveActivityToken } from "./LiveActivityToken";
import type { LiveActivityTokens } from "./LiveActivityTokens";
import { sendLiveActivityPush, type LiveActivityContentState } from "./sendLiveActivityPush";

/** Routine progress waits this long so a run of updates bundles into one push; needs-you and the end don't wait. */
const PROGRESS_DEBOUNCE_MS = 3000;

function isBusy(session: Session): boolean {
  return session.status === "running" || session.status === "connecting";
}

/**
 * Keeps the Lock Screen and Dynamic Island of each running session current while the iPhone app isn't open:
 * the phone hands over its activity's push token, and this watches the session list to push updates. Status
 * changes and "Needs you" go at once; routine progress is bundled over a few seconds, because Apple budgets
 * frequent Live Activity pushes. The widget counts elapsed time itself from `startedAt`, so no push is needed
 * once a second.
 */
export class LiveActivityPush {
  /** When each busy session's current turn started; stable across updates so the widget's timer doesn't reset. */
  private turnStarted = new Map<string, number>();
  /** The last state pushed per session, so an unchanged list doesn't produce a push. */
  private lastPushed = new Map<string, string>();
  private timers = new Map<string, NodeJS.Timeout>();

  constructor(
    private sessions: SessionManager,
    private tokens: LiveActivityTokens,
  ) {
    sessions.subscribe((channel, payload) => {
      if (channel === "sessions:changed") this.changed(payload);
      else if (channel === "permission:requested" || channel === "question:asked") {
        void this.flush(payload.sessionId, true);
      }
    });
  }

  /** A token just registered: push the current state to it now rather than waiting for the next change. */
  refresh(sessionId: string): void {
    void this.flush(sessionId, true);
  }

  private changed(list: SessionListPayload): void {
    const sessions = [...list.pinned, ...list.unpinned];
    const seen = new Set<string>();
    for (const session of sessions) {
      seen.add(session.id);
      if (isBusy(session)) {
        if (!this.turnStarted.has(session.id)) this.turnStarted.set(session.id, Date.now());
        this.queue(session.id);
      } else {
        // Reads turnStarted synchronously, so deleting it right after is safe.
        void this.end(session.id);
        this.turnStarted.delete(session.id);
      }
    }
    // A session that vanished still had an activity: end it rather than leave it on the Lock Screen.
    for (const sessionId of [...this.turnStarted.keys()]) {
      if (!seen.has(sessionId)) {
        void this.end(sessionId);
        this.turnStarted.delete(sessionId);
      }
    }
  }

  /** Bundles routine progress; a needs-you flush or the session ending cancels the pending update. */
  private queue(sessionId: string): void {
    if (this.timers.has(sessionId)) return;
    this.timers.set(
      sessionId,
      setTimeout(() => {
        this.timers.delete(sessionId);
        void this.flush(sessionId);
      }, PROGRESS_DEBOUNCE_MS),
    );
  }

  private async flush(sessionId: string, force = false): Promise<void> {
    const timer = this.timers.get(sessionId);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(sessionId);
    }
    const session = this.sessions.getSession(sessionId);
    if (!session || !isBusy(session)) return;
    const startedAt = this.turnStarted.get(sessionId) ?? Date.now();
    const state = LiveActivityPush.state(session, startedAt);
    const key = JSON.stringify(state);
    // A fresh token needs the state even when nothing changed since the last push.
    if (!force && this.lastPushed.get(sessionId) === key) return;
    this.lastPushed.set(sessionId, key);
    await this.push(sessionId, "update", state);
  }

  /** The turn finished or the session died: one final push, then the tokens are done. */
  private async end(sessionId: string): Promise<void> {
    const startedAt = this.turnStarted.get(sessionId) ?? Date.now();
    const timer = this.timers.get(sessionId);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(sessionId);
    }
    const entries = (await this.tokens.list()).filter((entry) => entry.sessionId === sessionId);
    this.lastPushed.delete(sessionId);
    if (entries.length === 0) return;
    const session = this.sessions.getSession(sessionId);
    const state = session
      ? LiveActivityPush.state(session, startedAt)
      : { title: "Birdsong", status: "Finished", detail: "", needsYou: false, startedAt: startedAt / 1000 };
    state.status = session?.status === "error" ? "Failed" : "Finished";
    state.needsYou = false;
    await this.push(sessionId, "end", state);
    await this.tokens.removeSession(sessionId);
  }

  private async push(sessionId: string, event: "update" | "end", state: LiveActivityContentState): Promise<void> {
    const entries = (await this.tokens.list()).filter((entry) => entry.sessionId === sessionId);
    if (entries.length === 0) return;
    const { apnsKeyId, apnsTeamId } = getAppSettings();
    if (!apnsKeyId || !apnsTeamId) return;
    const pem = await apnsKeyStore.read();
    if (!pem) return;
    const jwt = apnsJwt(pem, apnsKeyId, apnsTeamId);
    await Promise.all(
      entries.map(async (entry: LiveActivityToken) => {
        try {
          const result = await sendLiveActivityPush({
            token: entry.token,
            sandbox: entry.sandbox,
            topic: entry.topic,
            jwt,
            event,
            state,
          });
          if (isDeadToken(result)) await this.tokens.removeToken(entry.token);
        } catch (error) {
          console.warn(`[push] ${errorMessage(error)}`);
        }
      }),
    );
  }

  /** Mirrors the state the iPhone builds locally, so both agree on what the widget shows. */
  private static state(session: Session, startedAt: number): LiveActivityContentState {
    const needsYou = session.permissionRequest != null || session.question != null;
    const status = needsYou
      ? "Needs you"
      : session.status === "connecting"
        ? "Connecting"
        : session.status === "error"
          ? "Failed"
          : "Working";
    let detail: string = session.agent;
    if (session.workflow) {
      const w = session.workflow;
      detail = `${w.name} · Step ${w.step} of ${w.steps}`;
      if (w.round && w.rounds) detail += ` · Round ${w.round} of ${w.rounds}`;
    }
    return {
      title: clipText(session.title.split("\n").find((line) => line.trim()) ?? "Birdsong", 120),
      status,
      detail,
      needsYou,
      startedAt: startedAt / 1000,
    };
  }
}
