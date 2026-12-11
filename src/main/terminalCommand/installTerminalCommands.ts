import { rm, symlink } from "node:fs/promises";
import type { TerminalCommand } from "../../shared/terminalCommand";
import { linkAsAdmin } from "./linkAsAdmin";
import { readTerminalCommands } from "./readTerminalCommands";
import { terminalCommandScript } from "./terminalCommandScript";

/** Link the missing names onto the user's PATH, leaving taken ones alone; returns how they stand after. */
export async function installTerminalCommands(): Promise<TerminalCommand[]> {
  const script = terminalCommandScript();
  // Opened straight from the DMG or Downloads, the app's path won't last.
  if (/^\/Volumes\/|\/AppTranslocation\//.test(script)) throw new Error("Move Birdsong to Applications first.");
  const denied: string[] = [];
  for (const { state, path } of await readTerminalCommands()) {
    if (state !== "missing") continue;
    try {
      // Anything there is a link to another copy of Birdsong.
      await rm(path, { force: true });
      await symlink(script, path);
    } catch {
      denied.push(path);
    }
  }
  if (denied.length) await linkAsAdmin(script, denied);
  return readTerminalCommands();
}
