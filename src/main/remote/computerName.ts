import { execFile } from "node:child_process";
import { hostname } from "node:os";
import { promisify } from "node:util";

const run = promisify(execFile);
let cached: Promise<string> | null = null;

/**
 * This computer's friendly name, which the phones suggest as the server name when pairing:
 * macOS's Computer Name (e.g. "Chris's MacBook Pro"), else the host name without `.local`.
 */
export function computerName(): Promise<string> {
  cached ??= readComputerName();
  return cached;
}

async function readComputerName(): Promise<string> {
  if (process.platform === "darwin") {
    try {
      const { stdout } = await run("/usr/sbin/scutil", ["--get", "ComputerName"], { timeout: 2000 });
      const name = stdout.trim();
      if (name) return name;
    } catch {
      // Fall back to the host name.
    }
  }
  return hostname().replace(/\.local$/, "");
}
