import { hostname } from "node:os";
import { scutilName } from "./scutilName";

let cached: Promise<string> | null = null;

/**
 * This computer's friendly name, which the phones suggest as the server name when pairing:
 * macOS's Computer Name (e.g. "Chris's MacBook Pro"), else the host name without `.local`.
 */
export function computerName(): Promise<string> {
  cached ??= scutilName("ComputerName").then((name) => name ?? hostname().replace(/\.local$/, ""));
  return cached;
}
