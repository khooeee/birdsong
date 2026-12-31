import { randomUUID } from "node:crypto";
import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { AgentKind } from "../../../shared/agentKind";
import type { BackgroundTask } from "../../../shared/backgroundTask";
import { startsBackgroundWork } from "../startsBackgroundWork";
import type { BackgroundTaskUpdate } from "./BackgroundTaskUpdate";
import { readOutputFile } from "./readOutputFile";
import { readToolCallTask } from "./readToolCallTask";
import { stopBackgroundTask } from "./stopBackgroundTask";
import { ToolCallOutputs } from "./ToolCallOutputs";
import { watchProcessExit } from "./watchProcessExit";

type Deps = {
  agent: AgentKind;
  connection: () => acp.ClientConnection | null;
  sessionId: () => string | null;
  /** The list changed, or was asked to drop its finished tasks. */
  onChange: (tasks: BackgroundTasks) => void;
};

type Tracked = Omit<BackgroundTask, "hasOutput"> & {
  key: string;
  toolCallId?: string;
  outputPath?: string;
  unwatch?: () => void;
};

/** Finished tasks a long turn keeps listed. */
const MAX_FINISHED = 20;
const MAX_NAME = 200;

/** The commands one agent session runs in the background. A finished one stays listed until the next message. */
export class BackgroundTasks {
  /** By the agent's own id, oldest first. */
  private readonly tasks = new Map<string, Tracked>();
  /** Background tool calls that never became a task here: their end is unknown, so the agent has to stay open. */
  private readonly untracked = new Set<string>();
  private readonly outputs = new ToolCallOutputs();
  /** Claude and Codex announce every background command and subagent themselves. */
  private readonly announced: boolean;

  constructor(private readonly deps: Deps) {
    this.announced = deps.agent === "claude" || deps.agent === "codex";
  }

  list(): BackgroundTask[] {
    return [...this.tasks.values()].map((task) => ({
      id: task.id,
      name: task.name,
      state: task.state,
      startedAt: task.startedAt,
      endedAt: task.endedAt,
      canStop: task.canStop && task.state === "running",
      hasOutput: this.hasOutput(task),
    }));
  }

  /** Something still runs that stopping the agent process would end. */
  get mayBeRunning(): boolean {
    return this.untracked.size > 0 || this.running().length > 0;
  }

  apply(update: BackgroundTaskUpdate): void {
    if (update.type === "started") return this.start(update);
    const task = this.tasks.get(update.key);
    if (!task) return;
    const hadOutput = this.hasOutput(task);
    if (update.outputPath) task.outputPath = update.outputPath;
    // An agent may correct how a task ended.
    if (update.type === "ended" && task.state !== update.state) this.end(task, update.state);
    else if (hadOutput === this.hasOutput(task)) return;
    this.changed();
  }

  /** A live tool call as it stands after an update, and the update itself. */
  noteToolCall(tool: acp.ToolCallUpdate, update: acp.ToolCallUpdate): void {
    const { toolCallId, status } = update;
    const before = this.byToolCall(toolCallId);
    const hadOutput = !!before && this.hasOutput(before);
    this.outputs.note(update);
    const reported = readToolCallTask(tool, update);
    if (reported) this.apply(reported);
    const task = this.byToolCall(toolCallId);
    if (task) {
      if (task === before && hadOutput !== this.hasOutput(task)) this.changed();
      return;
    }
    if (status === "completed" || status === "failed") this.outputs.drop(toolCallId);
    if (status === "failed") this.untracked.delete(toolCallId);
    else if (!this.announced && startsBackgroundWork(update)) this.untracked.add(toolCallId);
  }

  /** The user sent a message: finished tasks leave the list. */
  clearFinished(): void {
    this.dropFinished(0);
    this.deps.onChange(this);
  }

  /** The agent process ended, and its commands with it. */
  endAll(): void {
    this.untracked.clear();
    const running = this.running();
    for (const task of running) this.end(task, "stopped");
    if (running.length) this.changed();
  }

  /** The end of a task's output as plain text; null when the task is no longer listed. */
  async output(id: string): Promise<string | null> {
    const task = this.byId(id);
    if (!task) return null;
    return task.outputPath ? readOutputFile(task.outputPath) : this.outputs.text(task.toolCallId);
  }

  /** False when the agent did not stop it, such as when it had already ended. */
  async stop(id: string): Promise<boolean> {
    const task = this.byId(id);
    const connection = this.deps.connection();
    const sessionId = this.deps.sessionId();
    if (!task?.canStop || task.state !== "running" || !connection || !sessionId) return false;
    return stopBackgroundTask(connection, this.deps.agent, sessionId, task.key);
  }

  private start({ type: _type, key, name, pid, ...update }: Extract<BackgroundTaskUpdate, { type: "started" }>): void {
    if (this.tasks.has(key)) return;
    if (update.toolCallId) this.untracked.delete(update.toolCallId);
    const task: Tracked = {
      ...update,
      key,
      id: randomUUID(),
      name: name.replace(/\s+/g, " ").trim().slice(0, MAX_NAME),
      state: "running",
      startedAt: Date.now(),
    };
    if (pid !== undefined) task.unwatch = watchProcessExit(pid, () => this.apply({ type: "ended", key, state: "completed" }));
    this.tasks.set(key, task);
    this.changed();
  }

  private end(task: Tracked, state: BackgroundTask["state"]): void {
    task.unwatch?.();
    task.state = state;
    task.endedAt ??= Date.now();
  }

  private changed(): void {
    this.dropFinished(MAX_FINISHED);
    this.deps.onChange(this);
  }

  private dropFinished(keep: number): void {
    const finished = [...this.tasks.values()].filter((task) => task.state !== "running");
    for (const task of finished.slice(0, Math.max(0, finished.length - keep))) {
      this.tasks.delete(task.key);
      if (task.toolCallId) this.outputs.drop(task.toolCallId);
    }
  }

  private hasOutput(task: Tracked): boolean {
    return !!task.outputPath || this.outputs.has(task.toolCallId);
  }

  private running(): Tracked[] {
    return [...this.tasks.values()].filter((task) => task.state === "running");
  }

  private byId(id: string): Tracked | undefined {
    return [...this.tasks.values()].find((task) => task.id === id);
  }

  private byToolCall(toolCallId: string): Tracked | undefined {
    return [...this.tasks.values()].find((task) => task.toolCallId === toolCallId);
  }
}
