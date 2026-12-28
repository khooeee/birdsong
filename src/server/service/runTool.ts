import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);

/** Run a system command; throws with what it printed when it fails. */
export async function runTool(command: string, ...args: string[]): Promise<void> {
  try {
    await run(command, args);
  } catch (error) {
    const { stderr, message } = error as Error & { stderr?: string };
    throw new Error(`${[command, ...args].join(" ")} failed: ${stderr?.trim() || message}`);
  }
}
