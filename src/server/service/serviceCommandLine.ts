import { realpathSync } from "node:fs";
import { delimiter, join } from "node:path";
import { packageRoot } from "../platform/packageRoot";

/** What the background service runs. */
export function serviceCommandLine(): string[] {
  return [stableNode(), join(packageRoot(), "assets", "server", "birdsong-server.mjs"), "run"];
}

/** The `node` on `PATH` when it is this one. Homebrew deletes the versioned folder it links to when it updates Node. */
function stableNode(): string {
  for (const dir of (process.env.PATH ?? "").split(delimiter)) {
    const path = join(dir, "node");
    try {
      if (dir.startsWith("/") && realpathSync(path) === process.execPath) return path;
    } catch {
      // Not in this folder.
    }
  }
  return process.execPath;
}
