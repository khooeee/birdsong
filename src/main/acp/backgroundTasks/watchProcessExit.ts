const EVERY_MS = 2_000;

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // Any other error, such as EPERM, means the process exists.
    return (error as NodeJS.ErrnoException).code !== "ESRCH";
  }
}

/** Calls `onExit` once the process is gone; returns a function that stops watching. */
export function watchProcessExit(pid: number, onExit: () => void): () => void {
  const timer = setInterval(() => {
    if (isAlive(pid)) return;
    clearInterval(timer);
    onExit();
  }, EVERY_MS);
  timer.unref();
  return () => clearInterval(timer);
}
