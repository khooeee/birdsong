import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);

/** One of this Mac's names from System Settings → General → Sharing, or null elsewhere or when unset. */
export async function scutilName(key: "ComputerName" | "LocalHostName"): Promise<string | null> {
  if (process.platform !== "darwin") return null;
  try {
    const { stdout } = await run("/usr/sbin/scutil", ["--get", key], { timeout: 2000 });
    return stdout.trim() || null;
  } catch {
    return null;
  }
}
