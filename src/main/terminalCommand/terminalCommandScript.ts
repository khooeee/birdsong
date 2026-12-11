import { app } from "electron";
import { join } from "node:path";

/** The `birdsong` command's script: the packaged extraResource, or `assets/cli` in a dev checkout. */
export function terminalCommandScript(): string {
  return join(app.isPackaged ? process.resourcesPath : join(process.cwd(), "assets"), "cli", "birdsong.mjs");
}
