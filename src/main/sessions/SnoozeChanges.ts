import type { ManagedSession } from "./ManagedSession";

/**
 * Counts changes to each session's snooze, so a snooze that waited on GitHub is not set after the session was pinned
 * or moved into or out of a group meanwhile.
 */
export class SnoozeChanges {
  private readonly counts = new WeakMap<ManagedSession, number>();

  note(session: ManagedSession): void {
    this.counts.set(session, (this.counts.get(session) ?? 0) + 1);
  }

  /** The returned check throws when the snooze changed since, or `current` no longer finds this session. */
  guard(session: ManagedSession, current: () => ManagedSession): () => void {
    const count = this.counts.get(session);
    return () => {
      if (session !== current() || count !== this.counts.get(session)) {
        throw new Error("The session's snooze changed while checking GitHub. Snooze it again.");
      }
    };
  }
}
