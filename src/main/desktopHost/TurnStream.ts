import type { TurnDelta, TurnKey } from "../../shared/desktopLink/desktopLinkMessages";
import { TurnDeltaWriter } from "../../shared/desktopLink/TurnDeltaWriter";
import type { TranscriptTurn } from "../../shared/transcript";

/** Streaming turns resend the whole turn per chunk; send the newest this often. */
const THROTTLE_MS = 100;

type Deps = {
  send: (key: TurnKey, delta: TurnDelta) => void;
  /** The connection is still sending earlier updates. */
  busy: () => boolean;
};

/** Streamed turns on their way to one window on another computer, throttled and cut down to what changed. */
export class TurnStream {
  private readonly deltas = new TurnDeltaWriter();
  private readonly pending = new Map<string, { key: TurnKey; turn: TranscriptTurn }>();
  private timer: NodeJS.Timeout | null = null;

  constructor(private readonly deps: Deps) {}

  queue(key: TurnKey, turn: TranscriptTurn): void {
    this.pending.set(JSON.stringify([key.sessionId, key.subagentId, turn.id]), { key, turn });
    // A finished turn goes out now, so the window never shows a stale "running".
    if (turn.status !== "running") return this.flush();
    this.timer ??= setTimeout(() => this.onTimer(), THROTTLE_MS);
  }

  /** A whole transcript replaces the session's queued turns. */
  forget(sessionId: string): void {
    for (const [id, { key }] of this.pending) {
      if (key.sessionId === sessionId && !key.subagentId) this.pending.delete(id);
    }
  }

  stop(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.pending.clear();
  }

  private onTimer(): void {
    this.timer = null;
    if (this.deps.busy()) this.timer = setTimeout(() => this.onTimer(), THROTTLE_MS);
    else this.flush();
  }

  private flush(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    const turns = [...this.pending.values()];
    this.pending.clear();
    for (const { key, turn } of turns) this.deps.send(key, this.deltas.write(key, turn));
  }
}
