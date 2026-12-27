import { app, dialog } from "electron";
import { writeFileSync } from "node:fs";
import path from "node:path";

/** Tell the user about an error nothing caught in the main process, or note it and exit when Birdsong will be reopened. */
export function reportMainError(error: Error, reopens: () => boolean): void {
  if (!app.isReady()) return;
  const detail = error.stack ?? String(error);
  if (!reopens()) {
    dialog.showErrorBox("A JavaScript error occurred in the main process", detail);
    return;
  }
  // A blocking error box would leave the phone offline until someone dismisses it.
  console.error(detail);
  try {
    const log = path.join(app.getPath("userData"), "last-crash.log");
    writeFileSync(log, `${new Date().toISOString()}\n${detail}\n`, { mode: 0o600 });
  } catch {
    // A full disk must not block recovery.
  }
  app.exit(1);
}
