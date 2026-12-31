import * as fs from "node:fs/promises";
import { plainOutputTail } from "../../shell/plainOutputTail";
import { isMissingFile } from "../../storage/isMissingFile";

const TAIL_BYTES = 128_000;

/** The end of a command's output file as plain text; empty when the file does not exist. */
export async function readOutputFile(path: string): Promise<string> {
  try {
    // Before opening it: opening a named pipe waits until something writes to it.
    const stat = await fs.stat(path);
    if (!stat.isFile()) return "";
    const start = Math.max(0, stat.size - TAIL_BYTES);
    const file = await fs.open(path, "r");
    try {
      const buffer = Buffer.alloc(stat.size - start);
      const { bytesRead } = await file.read(buffer, 0, buffer.length, start);
      return plainOutputTail(buffer.toString("utf8", 0, bytesRead), start > 0);
    } finally {
      await file.close();
    }
  } catch (error) {
    if (isMissingFile(error)) return "";
    throw error;
  }
}
