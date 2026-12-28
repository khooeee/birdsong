const TICK_MS = 15_000;
/** A tick this late means the computer slept; a busy moment is never this long. */
const SLEPT_MS = 30_000;

/** Calls `listener` soon after the computer wakes. Node hears nothing of sleep, but its clock jumps. */
export function onWake(listener: () => void): () => void {
  let last = Date.now();
  const timer = setInterval(() => {
    const now = Date.now();
    if (now - last > TICK_MS + SLEPT_MS) listener();
    last = now;
  }, TICK_MS);
  timer.unref();
  return () => clearInterval(timer);
}
