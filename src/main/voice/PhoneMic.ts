import { randomUUID } from "node:crypto";
import { listenerSet } from "../../shared/listenerSet";

const CONFIRM_MS = 3000;

type Host = {
  paused: () => boolean;
  setPaused: (paused: boolean) => void;
  onMissed: () => void;
  stop: () => void;
};

/** A fresh id per mobile connection keeps delayed mic requests from affecting a replacement peer. */
export class PhoneMic {
  readonly changes = listenerSet();
  private id: string | null = null;
  private waiting?: NodeJS.Timeout;

  constructor(private readonly host: Host) {}

  start(): void {
    this.id = randomUUID();
  }

  end(): void {
    clearTimeout(this.waiting);
    this.id = null;
  }

  snapshot() {
    return { id: this.id, paused: this.host.paused() };
  }

  /** A spoken command may arrive while the phone's event stream is down. Reconnect muted if it misses the request. */
  requestPause(): void {
    if (!this.id) return this.host.stop(); // Older mobile apps can only disconnect.
    if (this.host.paused()) return;
    this.host.setPaused(true);
    this.changes.notify();
    this.waiting = setTimeout(this.host.onMissed, CONFIRM_MS);
  }

  /** The device reports a tap or confirms it disabled its track in response to a spoken command. */
  set(id: string, paused: boolean): boolean {
    if (id !== this.id) return false;
    clearTimeout(this.waiting);
    this.host.setPaused(paused);
    return true;
  }
}
