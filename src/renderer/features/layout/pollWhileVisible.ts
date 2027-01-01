/**
 * Runs `read` now, `everyMs` after each run ends, and when the window comes back into view. It waits while the window is
 * hidden, and never runs twice at once. Without `everyMs` it doesn't repeat on its own. `read` handles its own failures;
 * it must drop its result once `stopped` says so. Returns a function that stops it, to return from an effect.
 */
export function pollWhileVisible(read: (stopped: () => boolean) => Promise<void>, everyMs?: number): () => void {
  let timer: number | undefined;
  let reading = false;
  let stopped = false;
  const run = async () => {
    window.clearTimeout(timer);
    if (reading || document.hidden) return;
    reading = true;
    await read(() => stopped);
    reading = false;
    if (!stopped && everyMs !== undefined) timer = window.setTimeout(run, everyMs);
  };
  void run();
  document.addEventListener("visibilitychange", run);
  return () => {
    stopped = true;
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", run);
  };
}
