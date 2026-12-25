import { execFileSync } from "node:child_process";
import * as path from "node:path";

/**
 * False when a terminal or another app started Birdsong directly. macOS then goes by what that app may use, and
 * kills Birdsong for touching something the app doesn't declare, such as Bluetooth.
 */
export function hasOwnPermissions(): boolean {
  // macOS sets this to the app it opened, and programs that app starts inherit it.
  const opened = process.env.__CFBundleIdentifier;
  if (process.platform !== "darwin" || !opened) return true;
  const plist = path.join(path.dirname(process.execPath), "..", "Info.plist");
  try {
    return execFileSync("plutil", ["-extract", "CFBundleIdentifier", "raw", plist], { encoding: "utf8" }).trim() === opened;
  } catch {
    return false;
  }
}
