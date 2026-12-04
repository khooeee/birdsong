import { randomUUID } from "node:crypto";
import * as fs from "node:fs/promises";
import type { TranscriptItem, TranscriptTurn } from "../../shared/transcript";
import { shellEnv } from "../shellEnv/shellEnv";
import { ShellOutputBuffer } from "../shell/ShellOutputBuffer";
import { shellReport } from "../shell/shellReport";
import { spawnShellCommand } from "../shell/spawnShellCommand";
import { recordTurn } from "./recordTurn";
import type { SessionDeps } from "./SessionDeps";

/** How often streamed output reaches the transcript. */
const FLUSH_MS = 150;

async function isFolder(path: string): Promise<boolean> {
  return fs.stat(path).then((stat) => stat.isDirectory(), () => false);
}

/**
 * `!` commands from the composer. Each runs on the Mac in the session's folder as its own turn, beside whatever
 * the agent is doing; the agent hears about it with its next prompt. Stop ends commands before the agent's turn.
 */
export class SessionShell {
  constructor(
    private readonly deps: SessionDeps,
    private readonly cancelAgent: (sessionId: string) => Promise<void>,
  ) {}

  /** Start `command` and return its turn id; its output streams into that turn. */
  async run(sessionId: string, command: string): Promise<string> {
    const { state, hydration, persistence } = this.deps;
    const session = await hydration.ensure(sessionId);
    if (!session) throw new Error("No session");
    const text = command.trim();
    if (!text) throw new Error("command is required");
    const { cwd } = session;
    if (!(await isFolder(cwd))) throw new Error(`Folder not found: ${cwd}`);
    const env = await shellEnv.get();

    const at = Date.now();
    const user: TranscriptItem = { id: randomUUID(), role: "shell", text, at };
    const turn = { id: randomUUID(), at, user, events: [], fileChanges: [] };
    const outputId = randomUUID();
    const output = new ShellOutputBuffer();
    const write = (status: TranscriptTurn["status"], exitCode?: number) => {
      const assistant: TranscriptItem = { id: outputId, role: "shell", text: output.text(), at, exitCode };
      recordTurn(state, sessionId, { ...turn, assistant, status });
    };
    write("running");
    state.bumpSession(sessionId);
    state.emitSessions();
    persistence.queuePersist();

    let timer: NodeJS.Timeout | null = null;
    let forget = () => {};
    const shell = spawnShellCommand(text, cwd, env, (chunk) => {
      output.append(chunk);
      timer ??= setTimeout(() => {
        timer = null;
        write("running");
      }, FLUSH_MS);
    }, (exitCode) => {
      if (timer) clearTimeout(timer);
      forget();
      write(exitCode === null ? "stopped" : "complete", exitCode ?? undefined);
      state.shells.noteFinished(sessionId, shellReport(cwd, text, output.text(), exitCode));
      persistence.queuePersist();
    });
    forget = state.shells.track(sessionId, shell);
    return turn.id;
  }

  /** The Stop button: ends the session's running commands first; with none left to stop, the agent's turn. */
  async stop(sessionId: string): Promise<void> {
    if (!this.deps.state.shells.stop(sessionId)) await this.cancelAgent(sessionId);
  }
}
