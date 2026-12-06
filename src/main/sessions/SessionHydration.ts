import type { Session } from "../../shared/session";
import { ensureSessionHydrated } from "../hydration/ensureSessionHydrated";
import { forgetMissingSession } from "../hydration/forgetMissingSession";
import { reopenSession } from "../hydration/reopenSession";
import type { SessionState } from "./SessionState";
import type { SessionPersistence } from "./SessionPersistence";

/** Loads sessions from disk on demand and drops ones whose folder is gone. */
export class SessionHydration {
  constructor(
    private readonly state: SessionState,
    private readonly persistence: SessionPersistence,
  ) {}

  ensure(sessionId: string): Promise<Session | null> {
    return ensureSessionHydrated(this.state, this.persistence, sessionId);
  }

  forgetMissing(sessionId: string): void {
    forgetMissingSession(this.state, this.persistence, sessionId);
  }

  reopen(sessionId: string): Promise<Session | null> {
    return reopenSession(this.state, this.persistence, sessionId);
  }
}
