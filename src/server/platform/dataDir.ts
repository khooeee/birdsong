import { homedir } from "node:os";
import { join } from "node:path";

/** The desktop app's data folder, so the server opens the same sessions and keeps the same pairings. */
export function dataDir(): string {
  if (process.platform === "darwin") return join(homedir(), "Library", "Application Support", "Birdsong");
  return join(process.env.XDG_CONFIG_HOME || join(homedir(), ".config"), "Birdsong");
}
