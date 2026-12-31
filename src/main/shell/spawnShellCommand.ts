import { spawn } from "node:child_process";
import { userShell } from "../shellEnv/userShell";

/** How long a stopped command gets to exit before it is killed. */
const KILL_AFTER_MS = 3_000;

export type ShellProcess = {
  /** Undefined when it could not start. */
  pid: number | undefined;
  /** Ask the command to end; false when it was already asked. */
  stop: () => boolean;
};

/**
 * Run `command` with the user's shell in `cwd`, in its own process group so Stop ends whatever it started.
 * No stdin and no terminal: pagers, prompts and editors exit instead of waiting. `onExit` gets null when a
 * signal ended it.
 */
export function spawnShellCommand(
  command: string,
  cwd: string,
  env: NodeJS.ProcessEnv,
  onOutput: (text: string) => void,
  onExit: (exitCode: number | null) => void,
): ShellProcess {
  const child = spawn(userShell(), ["-c", command], {
    cwd,
    env: { ...env, PAGER: "cat", GIT_PAGER: "cat", GIT_TERMINAL_PROMPT: "0" },
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let exited = false;
  let stopping = false;
  const finish = (exitCode: number | null) => {
    if (exited) return;
    exited = true;
    onExit(exitCode);
  };
  for (const stream of [child.stdout, child.stderr]) {
    stream.setEncoding("utf8");
    stream.on("data", onOutput);
  }
  child.on("error", (error) => {
    onOutput(`${error.message}\n`);
    finish(127);
  });
  child.on("close", (code) => finish(code));

  const signal = (name: NodeJS.Signals) => {
    if (exited || child.pid === undefined) return;
    try {
      process.kill(-child.pid, name);
    } catch {
      child.kill(name);
    }
  };
  return {
    pid: child.pid,
    stop: () => {
      if (exited || stopping) return false;
      stopping = true;
      signal("SIGTERM");
      setTimeout(() => signal("SIGKILL"), KILL_AFTER_MS).unref();
      return true;
    },
  };
}
