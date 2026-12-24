import { statSync } from "node:fs";

/** Changes whenever a file is saved, so the index can tell which sessions to read again. */
export function fileStamp(file: string): string {
  const stats = statSync(file, { throwIfNoEntry: false });
  return stats ? `${stats.mtimeMs}:${stats.size}` : "missing";
}
