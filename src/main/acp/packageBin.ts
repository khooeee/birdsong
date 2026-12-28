import { existsSync } from "node:fs";
import { join } from "node:path";
import { currentPlatform } from "../platform/currentPlatform";

/** Absolute path to a pinned adapter bin (never go through npx). */
export function packageBin(packageName: string): string {
  const root = currentPlatform.get().adaptersDir;
  const entry = join(root, "node_modules", ...packageName.split("/"), "dist", "index.js");
  if (existsSync(entry)) return entry;
  throw new Error(`ACP adapter not installed: ${packageName}`);
}
