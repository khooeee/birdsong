import { installStdioGuards } from "../../main/lifecycle/installStdioGuards";

/** How long a crash may spend saving before it exits anyway. */
const CRASH_SAVE_MS = 10_000;

/**
 * Save and exit on Ctrl+C, `kill`, a closed terminal or a crash. A second Ctrl+C exits at once.
 * Returns what does the same for `birdsong-server stop`.
 */
export function stopOnSignals(stop: () => Promise<void>): () => void {
  let stopping = false;

  async function end(code: number): Promise<void> {
    if (stopping) process.exit(1);
    stopping = true;
    try {
      await stop();
    } catch (error) {
      console.error("Could not save everything:", error);
      code = 1;
    }
    process.exit(code);
  }

  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) process.on(signal, () => void end(0));
  // Exit code 1 has the background service start it again.
  installStdioGuards((error) => {
    console.error(error);
    setTimeout(() => process.exit(1), CRASH_SAVE_MS).unref();
    void end(1);
  });
  // Node would treat these as crashes; Electron, which the rest of the code is written for, only warns.
  process.on("unhandledRejection", (error) => console.error("Unhandled rejection:", error));
  return () => void end(0);
}
