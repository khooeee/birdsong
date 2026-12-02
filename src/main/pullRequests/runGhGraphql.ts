import { spawn } from "node:child_process";
import { homedir, tmpdir } from "node:os";
import { isRecord } from "../../shared/isRecord";
import { shellEnv } from "../shellEnv/shellEnv";

const TIMEOUT_MS = 30_000;

function firstLine(text: string): string {
  return text.trim().split("\n")[0] ?? "";
}

/**
 * Runs a GraphQL query through the user's `gh` sign-in and resolves with its `data`.
 * `gh` exits non-zero when any field fails (a missing repository), but still prints the
 * rest, so partial data resolves too. Variables are passed as strings, never spliced into the query.
 */
export async function runGhGraphql(query: string, variables: Record<string, string>): Promise<Record<string, unknown>> {
  const env = await shellEnv.get();
  const args = ["api", "graphql", "-f", `query=${query}`];
  for (const [name, value] of Object.entries(variables)) args.push("-f", `${name}=${value}`);
  return new Promise((resolve, reject) => {
    const child = spawn("gh", args, {
      cwd: tmpdir(),
      env: { ...env, HOME: env.HOME || homedir(), GH_PROMPT_DISABLED: "1", NO_COLOR: "1" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    let done = false;
    const finish = (error: Error | null, data?: Record<string, unknown>) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (data) resolve(data);
      else reject(error ?? new Error("gh returned no data"));
    };
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      finish(new Error(`gh timed out after ${TIMEOUT_MS / 1000}s`));
    }, TIMEOUT_MS);
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("error", (error: NodeJS.ErrnoException) =>
      finish(error.code === "ENOENT" ? new Error("Command not found: gh") : error));
    child.on("close", (code) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(stdout);
      } catch {
        parsed = null;
      }
      if (isRecord(parsed) && isRecord(parsed.data)) finish(null, parsed.data);
      else finish(new Error(firstLine(stderr) || `gh exited with ${code}`));
    });
  });
}
