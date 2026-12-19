import type { Session } from "../../shared/session";
import { ensureSessionHydrated } from "../hydration/ensureSessionHydrated";
import { forgetMissingSession } from "../hydration/forgetMissingSession";
import { reopenSession } from "../hydration/reopenSession";
import type { SessionState } from "./SessionState";
import type { SessionPersistence } from "./SessionPersistence";

/** Loads sessions from disk on demand and drops ones whose folder is gone. */
export class SessionHydration {
  /** One load per session: the restore kick and the renderer's first fetch share it. */
  private pending = new Map<string, Promise<Session | null>>();

  constructor(
    private readonly state: SessionState,
    private readonly persistence: SessionPersistence,
  ) {}

  ensure(sessionId: string): Promise<Session | null> {
    const running = this.pending.get(sessionId);
    if (running) return running;
    const load = ensureSessionHydrated(this.state, this.persistence, sessionId);
    this.pending.set(sessionId, load);
    const cleanup = () => this.pending.delete(sessionId);
    void load.then(cleanup, cleanup);
    return load;
  }

  forgetMissing(sessionId: string): void {
    forgetMissingSession(this.state, this.persistence, sessionId);
  }

  reopen(sessionId: string): Promise<Session | null> {
    return reopenSession(this.state, this.persistence, sessionId);
  }
}
