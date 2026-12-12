import * as path from "node:path";
import type { ToolCallUpdate } from "@agentclientprotocol/sdk/unstable";
import { errorMessage } from "../../shared/errorMessage";
import { runGit } from "../git/runGit";
import { toolCommand } from "../acp/toolCommand";
import { toolFileChanges } from "../acp/toolFileChanges";
import type { SessionWorkingFolders } from "./SessionWorkingFolders";
import { createdWorktrees } from "./createdWorktrees";
import { shellWorktreeCommands } from "./shellWorktreeCommands";

/** Tool calls that never finish (a cancelled turn) are forgotten after this long. */
const STALE_MS = 60 * 60_000;

/**
 * Keeps each session's Files view in step with its agent's work: worktrees it adds or edits files
 * in appear, and worktrees it removes go. Reads never add a folder, so inspecting another checkout
 * leaves Files view alone.
 */
export class AgentWorktrees {
  /** When each live tool call was first seen, keyed by session and tool call. */
  private started = new Map<string, number>();

  constructor(private readonly folders: SessionWorkingFolders) {}

  note(session: { id: string; cwd: string }, tool: ToolCallUpdate): void {
    const key = `${session.id}\0${tool.toolCallId}`;
    const now = Date.now();
    if (!this.started.has(key)) this.forgetStale(now).set(key, now);
    if (tool.status !== "completed" && tool.status !== "failed") return;
    const since = this.started.get(key) ?? now;
    this.started.delete(key);
    // A failed command may still have added or removed a worktree before a later step failed.
    void this.apply(session, tool, since).catch((err) => console.warn("[folders]", errorMessage(err)));
  }

  private async apply(session: { id: string; cwd: string }, tool: ToolCallUpdate, since: number): Promise<void> {
    if (tool.kind !== "execute") {
      if (tool.status !== "completed") return;
      for (const file of toolFileChanges(tool, session.cwd)) await this.addCheckoutOf(session.id, file.path);
      return;
    }
    const run = toolCommand(tool, session.cwd);
    if (!run || !/\bworktree\b/.test(run.command)) return;
    for (const command of shellWorktreeCommands(run.command, run.cwd)) {
      if (command.action === "remove") await this.folders.pruneMissing(session.id);
      else for (const worktree of await createdWorktrees(command, since)) await this.folders.add(session.id, worktree);
    }
  }

  /** An edited file's checkout joins Files view unless a listed folder of that checkout holds it. */
  private async addCheckoutOf(sessionId: string, file: string): Promise<void> {
    const top = (await runGit(path.dirname(file), ["rev-parse", "--show-toplevel"]).catch(() => "")).trim();
    if (!top) return;
    const listed = this.folders.list(sessionId).some((folder) => isWithin(folder.path, top) && isWithin(file, folder.path));
    if (!listed) await this.folders.add(sessionId, top);
  }

  private forgetStale(now: number): Map<string, number> {
    for (const [key, at] of this.started) {
      if (now - at > STALE_MS) this.started.delete(key);
    }
    return this.started;
  }
}

function isWithin(child: string, parent: string): boolean {
  const relative = path.relative(parent, child);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}
