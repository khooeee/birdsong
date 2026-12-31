import type { ShellProcess } from "./spawnShellCommand";

/** Each session's running `!` commands, and the finished ones its agent has not been told about yet. */
export class ShellRuns {
  private running = new Map<string, Set<ShellProcess>>();
  private unseen = new Map<string, string[]>();

  /** Track a started command; call the returned function when it exits. */
  track(sessionId: string, shell: ShellProcess): () => void {
    const set = this.running.get(sessionId) ?? new Set();
    set.add(shell);
    this.running.set(sessionId, set);
    return () => {
      set.delete(shell);
      if (!set.size && this.running.get(sessionId) === set) this.running.delete(sessionId);
    };
  }

  /** Every running command's process, with its session. */
  pids(): [sessionId: string, pid: number | undefined][] {
    return [...this.running].flatMap(([sessionId, shells]) =>
      [...shells].map(({ pid }): [string, number | undefined] => [sessionId, pid]));
  }

  /** Stop the session's running commands; false when none was left to stop. */
  stop(sessionId: string): boolean {
    let stopped = false;
    for (const shell of this.running.get(sessionId) ?? []) stopped = shell.stop() || stopped;
    return stopped;
  }

  stopAll(): void {
    for (const sessionId of this.running.keys()) this.stop(sessionId);
  }

  /** Hold a finished command's report for the agent's next prompt. */
  noteFinished(sessionId: string, report: string): void {
    this.unseen.set(sessionId, [...(this.unseen.get(sessionId) ?? []), report]);
  }

  /** The reports since the agent's last prompt, handed over once; null when there are none. */
  takeUnseen(sessionId: string): string | null {
    const reports = this.unseen.get(sessionId);
    if (!reports?.length) return null;
    this.unseen.delete(sessionId);
    return [
      "The user ran these shell commands themselves in Birdsong since your last prompt; you did not run them:",
      ...reports,
    ].join("\n\n");
  }
}
