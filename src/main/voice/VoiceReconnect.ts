import { setTimeout as sleep } from "node:timers/promises";

const MAX_RETRIES = 3;

/** Backoff state for a dropped desktop voice call; failures before the first open are final. */
export class VoiceReconnect {
  private opened = false;
  private retries = 0;
  private reconnecting = false;
  /** Bumped on every start, so a reconnect waiting out its backoff can tell voice restarted meanwhile. */
  private run = 0;

  constructor(private readonly deps: {
    endCall: () => void;
    disconnect: () => void;
    setStatus: (state: "connecting") => void;
    /** Still connecting on the desktop peer, so the retry may proceed. */
    pending: () => boolean;
    connect: () => Promise<void>;
    fail: (reason: string) => void;
  }) {}

  /** A fresh call: the next drop counts as never opened. */
  begin(): void {
    this.run += 1;
    this.opened = false;
    this.retries = 0;
    this.reconnecting = false;
  }

  /** The peer opened: later drops retry with backoff instead of failing. */
  openedOnce(): void {
    this.opened = true;
    this.retries = 0;
  }

  /** Drops after a successful open retry with backoff; failures before the first open are final. */
  async dropped(reason: string): Promise<void> {
    if (this.reconnecting) return;
    if (!this.opened || this.retries >= MAX_RETRIES) return this.deps.fail(reason);
    this.retries += 1;
    this.reconnecting = true;
    const run = this.run;
    this.deps.endCall();
    this.deps.disconnect();
    this.deps.setStatus("connecting");
    await sleep(1000 * 2 ** (this.retries - 1));
    if (run !== this.run) return;
    this.reconnecting = false;
    if (!this.deps.pending()) return;
    await this.deps.connect();
  }
}
