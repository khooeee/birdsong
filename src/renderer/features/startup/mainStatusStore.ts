import { listenerSet } from "../../../shared/listenerSet";

/**
 * A status that lives in main, for `useSyncExternalStore`. Nothing is asked of main until the first `subscribe`, which
 * follows `onChange` and reads the current value with `get`. Until then it holds `initial`.
 */
export function mainStatusStore<T>(initial: T, onChange: (set: (next: T) => void) => unknown, get: () => Promise<T>) {
  let status = initial;
  let installed = false;
  const listeners = listenerSet();
  const set = (next: T) => {
    status = next;
    listeners.notify();
  };

  return {
    getSnapshot(): T {
      return status;
    },

    subscribe(listener: () => void): () => void {
      if (!installed) {
        installed = true;
        onChange(set);
        void get().then(set);
      }
      return listeners.subscribe(listener);
    },
  };
}
