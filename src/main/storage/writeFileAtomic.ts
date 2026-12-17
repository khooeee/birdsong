import * as fs from "node:fs/promises";
import * as path from "node:path";
import { KeyedQueue } from "./KeyedQueue";

/** Queued per target, so saves to one file never share a temp file or land out of order. */
const writes = new KeyedQueue();

/**
 * Write `body` to a temp file and rename it over `target`, so a crash never leaves a truncated file.
 * `mode` sets the file's permissions, e.g. 0o600 for secrets.
 */
export function writeFileAtomic(target: string, body: string, mode?: number): Promise<void> {
  return writes.run(target, async () => {
    const tmp = `${target}.${process.pid}.tmp`;
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(tmp, body, { encoding: "utf8", mode });
    await fs.rename(tmp, target);
  });
}
