/** Messages the user sent that still wait for their session's agent to start. Stop calls them off. */
export class PendingSends {
  private readonly stops = new Map<string, Set<() => void>>();

  /** The started agent, or null when Stop comes first. */
  async wait<Agent>(sessionId: string, started: Promise<Agent>): Promise<Agent | null> {
    const stopped = Promise.withResolvers<null>();
    const stop = () => stopped.resolve(null);
    const stops = this.stops.get(sessionId) ?? new Set();
    this.stops.set(sessionId, stops.add(stop));
    try {
      return await Promise.race([started, stopped.promise]);
    } finally {
      stops.delete(stop);
      if (!stops.size && this.stops.get(sessionId) === stops) this.stops.delete(sessionId);
    }
  }

  /** Call off the session's waiting messages; false when there are none. */
  stop(sessionId: string): boolean {
    const stops = this.stops.get(sessionId);
    stops?.forEach((stop) => stop());
    return !!stops;
  }
}
