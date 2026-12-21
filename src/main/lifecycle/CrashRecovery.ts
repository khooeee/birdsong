import { spawn, type ChildProcess } from "node:child_process";

const MAX_RESTARTS = 3;
const STABLE_MS = 60_000;

// The pipe belongs to the main process. Even a native crash closes it. Give the
// OS time to release the app lock and control port before starting the same build.
// Positional arguments keep paths and launch flags out of the shell program.
const WATCH = `
  read -r line && exit 0
  sleep 2
  exec "$@" </dev/null
`;

/** One idle helper while mobile access is enabled. Nothing installed at login. */
export class CrashRecovery {
  private readonly command: string[];
  private helper: ChildProcess | undefined;
  private reset: NodeJS.Timeout | undefined;
  private attempts = Number(process.env.BIRDSONG_RECOVERY_ATTEMPT) || 0;

  constructor(command: string[]) {
    this.command = command;
    // Don't pass restart history to agents or to a fresh launch from a terminal.
    delete process.env.BIRDSONG_RECOVERY_ATTEMPT;
  }

  get armed(): boolean {
    return this.helper?.pid !== undefined;
  }

  set(enabled: boolean): void {
    if (!enabled) {
      clearTimeout(this.reset);
      this.reset = undefined;
      this.helper?.kill();
      this.helper = undefined;
      return;
    }
    if (this.helper || this.reset || !["darwin", "linux"].includes(process.platform)) return;

    // After a minute of stable service, give the next crash a fresh budget.
    if (this.attempts > 0) {
      this.reset = setTimeout(() => {
        this.attempts = 0;
        this.set(false);
        this.set(true);
      }, STABLE_MS);
      this.reset.unref();
      if (this.attempts >= MAX_RESTARTS) return;
    }

    const helper = spawn("/bin/sh", ["-c", WATCH, "birdsong-recovery", ...this.command], {
      detached: true,
      stdio: ["pipe", "ignore", "ignore"],
      env: { ...process.env, BIRDSONG_RECOVERY_ATTEMPT: String(this.attempts + 1) },
    });
    this.helper = helper;
    helper.on("error", (error) => console.warn("[crash recovery]", error));
    helper.once("close", () => {
      if (this.helper === helper) this.helper = undefined;
    });
    helper.unref();
  }
}
