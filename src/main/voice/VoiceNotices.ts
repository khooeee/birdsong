import { randomUUID } from "node:crypto";
import { VoiceConversation } from "./VoiceConversation";

const QUIET_MS = 1000;
const MAX_QUEUED = 10;
const RETRY_DELAYS_MS = [1000, 4000];

type Result = { id: string; text: string; failures: number; retryAt: number };
type Announcement = {
  result: Result;
  /** A dedicated response carries this token. A get_status continuation is automatic. */
  requestId?: string;
  responseId?: string;
  spoken: boolean;
  completed: boolean;
  played: boolean;
};

/** Ordinary notices can be batched. Each coding result stays pending until its own reply finishes playing. */
export class VoiceNotices {
  static readonly HEADER = "[birdsong notice: not from the user]";

  private queue: string[] = [];
  private readonly results = new Map<string, Result>();
  private readonly seen = new Set<string>();
  private active?: Announcement;
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly isActive: () => boolean,
    private readonly isQuiet: (quietMs: number) => boolean,
    private readonly deliver: (text: string, requestId?: string) => void,
  ) {}

  push(text: string): void {
    if (!this.isActive()) return;
    this.queue.push(text);
    if (this.queue.length > MAX_QUEUED) this.queue.splice(0, this.queue.length - MAX_QUEUED);
    this.poke();
  }

  pushResult(id: string, text: string): void {
    if (!this.isActive() || this.seen.has(id)) return;
    this.seen.add(id);
    this.results.set(id, { id, text, failures: 0, retryAt: 0 });
    this.poke();
  }

  /** Progress is useful only right now. Never queue it behind speech or a real result. */
  acknowledgeSearch(): void {
    if (this.queue.length || this.results.size || !this.isActive() || !this.isQuiet(QUIET_MS)) return;
    this.deliver(`${VoiceNotices.HEADER} Web search in progress. Say only that you're still looking.`);
  }

  /** A status answer can carry its lastResult. Reading the tool output alone doesn't count as delivery. */
  take(lastResultId?: string): string[] {
    const items = this.queue.splice(0);
    const result = lastResultId && this.results.get(lastResultId);
    if (result && !this.active) {
      this.begin(result);
      items.push(result.text);
    }
    return items;
  }

  responseStarted(id: string, requestId: unknown): void {
    const active = this.active;
    if (!active || active.responseId || active.requestId !== requestId) return;
    active.responseId = id;
    this.timer?.refresh();
  }

  said(id: string): void {
    if (id && this.active?.responseId === id) this.active.spoken = true;
  }

  responseEnded(id: string, completed: boolean): void {
    const active = this.active;
    if (!active || active.responseId !== id) return;
    if (!completed || !active.spoken) return this.failed();
    active.completed = true;
    this.finishIfPlayed();
  }

  playback(id: string, state: "started" | "stopped" | "cleared"): void {
    if (this.active?.responseId !== id) return;
    if (state === "cleared") return this.release();
    this.timer?.refresh();
    this.active.played = state === "stopped";
    this.finishIfPlayed();
  }

  /** A rejected response.create has no response id. */
  rejected(): void {
    if (this.active && !this.active.responseId) this.failed();
  }

  /** After repeated failures, wait for fresh conversation or a reconnect before trying again. */
  userTurn(): void {
    for (const result of this.results.values()) {
      result.failures = 0;
      result.retryAt = 0;
    }
    // A new question can supersede an automatic status continuation before it starts.
    if (this.active && !this.active.requestId && !this.active.responseId) this.active = undefined;
    this.poke();
  }

  /** The replacement call gets pending results, never the old call's response ids. */
  reconnect(): void {
    this.active = undefined;
    this.userTurn();
  }

  clear(): void {
    clearTimeout(this.timer);
    this.active = undefined;
    this.queue = [];
    this.results.clear();
    this.seen.clear();
  }

  /** At a turn boundary, give results the next opening without waiting for a second of silence. */
  poke(): void {
    if (this.active) return;
    clearTimeout(this.timer);
    const now = Date.now();
    let delay = this.queue.length ? QUIET_MS : Infinity;
    for (const result of this.results.values()) delay = Math.min(delay, result.retryAt - now);
    if (Number.isFinite(delay)) this.schedule(Math.max(0, delay));
  }

  private begin(result: Result, requestId?: string): void {
    clearTimeout(this.timer);
    this.active = { result, requestId, spoken: false, completed: false, played: false };
    this.timer = setTimeout(() => this.failed(), VoiceConversation.STALE_RESPONSE_MS);
  }

  /** Generation and WebRTC playback can finish in either order. */
  private finishIfPlayed(): void {
    if (!this.active?.completed || !this.active.played) return;
    this.results.delete(this.active.result.id);
    this.release();
  }

  private failed(): void {
    if (!this.active) return;
    const result = this.active.result;
    result.retryAt = Date.now() + (RETRY_DELAYS_MS[result.failures++] ?? Infinity);
    this.release();
  }

  private release(): void {
    this.active = undefined;
    this.poke();
  }

  private schedule(delay: number): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), delay);
  }

  private flush(): void {
    if (!this.isActive()) return this.clear();
    const result = Array.from(this.results.values()).find((r) => r.retryAt <= Date.now());
    if (!result && !this.queue.length) return this.poke();
    if (!this.isQuiet(result ? 0 : QUIET_MS)) return this.schedule(QUIET_MS);
    if (result) {
      const requestId = randomUUID();
      this.begin(result, requestId);
      this.deliver(`${VoiceNotices.HEADER} Give this coding update now, even if the topic changed.\n\n${result.text}`, requestId);
    } else if (this.queue.length) {
      const items = this.queue.splice(0);
      this.deliver(`${VoiceNotices.HEADER} Tell the user briefly, then stop.\n\n${items.join("\n\n")}`);
      this.poke();
    }
  }
}
