import { runCli } from "../shellEnv/runCli";
import { stripAnsi } from "../../shared/stripAnsi";

/** Below the phones' 60-second request timeout, so a slow agent still answers with an error. */
const TIMEOUT_MS = 45_000;

function firstLine(text: string): string {
  return stripAnsi(text).trim().split("\n")[0] ?? "";
}

/**
 * Runs an agent CLI in the temp dir, so it picks up no project, and resolves with its stdout.
 * Rejects with the CLI's first error line on a non-zero exit, or on a timeout.
 */
export async function runUsageCommand(command: string, args: string[]): Promise<string> {
  const { code, stdout, stderr } = await runCli(command, args, TIMEOUT_MS);
  if (code === 0) return stdout;
  throw new Error(firstLine(stderr) || firstLine(stdout) || `${command} exited with ${code}`);
}
