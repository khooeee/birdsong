import { useEffect, useState } from "react";

/** What `load` returns, read once when the component mounts; `initial` until then, and if it fails. */
export function useLoadedOnce<T>(load: () => Promise<T>, initial: T): T {
  const [value, setValue] = useState(initial);

  // Only the first `load` counts, so callers can pass an inline function.
  useEffect(() => {
    let live = true;
    load().then(
      (loaded) => {
        if (live) setValue(loaded);
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, []);

  return value;
}
