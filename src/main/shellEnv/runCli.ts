import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { cliEnv } from "./cliEnv";
import type { CliRun } from "./CliRun";

/**
 * Runs a CLI in the temp dir with the user's shell environment and no stdin, so it picks up no
 * project and cannot wait on a prompt. Resolves on any exit; rejects only when the command is
 * missing or runs past `timeoutMs`.
 */
export async function runCli(
  command: string,
  args: string[],
  timeoutMs: number,
  extraEnv: Record<string, string> = {},
): Promise<CliRun> {
  const env = { ...(await cliEnv()), ...extraEnv };
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: tmpdir(), env, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    let done = false;
    const finish = (error: Error | null, code: number | null = null) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (error) reject(error);
      else resolve({ code, stdout, stderr });
    };
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      finish(new Error(`${command} timed out after ${Math.round(timeoutMs / 1000)}s`));
    }, timeoutMs);
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("error", (error: NodeJS.ErrnoException) =>
      finish(error.code === "ENOENT" ? new Error(`Command not found: ${command}`) : error));
    child.on("close", (code) => finish(null, code));
  });
}
