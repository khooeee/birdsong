/**
 * Antigravity and Devin accept a concurrent `session/prompt` as steering. A prompt
 * that arrives just after the turn ends can start another turn, so wait for all
 * outstanding requests before marking the session idle.
 */
export class MidTurnPrompts {
  private inFlight = new Set<Promise<string | null>>();

  /** Send without waiting; `onError` reports a failed request. */
  send(request: () => Promise<{ stopReason: string }>, onError: (error: unknown) => void): void {
    const tracked: Promise<string | null> = Promise.resolve()
      .then(request)
      .then(
        (response) => response.stopReason,
        (error: unknown) => {
          onError(error);
          return null;
        },
      )
      .finally(() => this.inFlight.delete(tracked));
    this.inFlight.add(tracked);
  }

  /** Resolve once every mid-turn prompt has, with the last stop reason any of them reported. */
  async settled(): Promise<string | null> {
    let stopReason: string | null = null;
    while (this.inFlight.size > 0) {
      for (const reason of await Promise.all(this.inFlight)) stopReason = reason ?? stopReason;
    }
    return stopReason;
  }
}
