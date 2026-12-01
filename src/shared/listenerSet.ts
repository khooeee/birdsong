/**
 * Change listeners for a store: `subscribe` fits `useSyncExternalStore`, `notify` calls each listener.
 * `subscribe` and `notify` never use `this`, so they can be passed around on their own.
 */
export function listenerSet<Args extends unknown[] = []>() {
  const listeners = new Set<(...args: Args) => void>();
  return {
    subscribe(listener: (...args: Args) => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    notify(...args: Args): void {
      listeners.forEach((listener) => listener(...args));
    },

    /** How many listeners are subscribed. */
    get size(): number {
      return listeners.size;
    },
  };
}
