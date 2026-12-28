import { spawn, type ChildProcess } from "node:child_process";

/**
 * Stops the computer idle-sleeping while on, never for a closed lid. A system command holds the block for as long as
 * `cat` runs, and `cat` runs until this process ends its input, by turning the block off or by exiting in any way.
 */
export class SleepBlocker {
  private child: ChildProcess | null = null;

  set(on: boolean): void {
    if (on === !!this.child) return;
    if (!on) {
      this.child?.stdin?.end();
      this.child = null;
      return;
    }
    const [command, ...args] = process.platform === "darwin"
      // Only on power, like the desktop app.
      ? ["/usr/bin/caffeinate", "-s", "cat"]
      : ["systemd-inhibit", "--what=idle", "--who=Birdsong", "--why=Other devices are connected", "cat"];
    const child = spawn(command!, args, { stdio: ["pipe", "ignore", "ignore"] });
    this.child = child;
    // Containers and minimal systems lack the command, and nothing puts them to sleep either.
    child.once("error", () => undefined);
    child.stdin.on("error", () => undefined);
  }
}
