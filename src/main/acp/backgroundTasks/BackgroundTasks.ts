import { randomUUID } from "node:crypto";
import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { AgentKind } from "../../../shared/agentKind";
import type { BackgroundTask } from "../../../shared/backgroundTask";
import { startsBackgroundWork } from "../startsBackgroundWork";
import type { BackgroundTaskUpdate } from "./BackgroundTaskUpdate";
import { claudeTaskOutputPath } from "./claudeTaskOutputPath";
import { readMonitorInput, type MonitorInput } from "./readMonitorInput";
import { readOutputFile } from "./readOutputFile";
import { readToolCallTask } from "./readToolCallTask";
import { stopBackgroundTask } from "./stopBackgroundTask";
import { ToolCallOutputs } from "./ToolCallOutputs";
import { watchProcessExit } from "./watchProcessExit";

type Deps = {
  agent: AgentKind;
  cwd: string | null;
  connection: () => acp.ClientConnection | null;
  sessionId: () => string | null;
  /** The list changed, or was asked to drop its finished tasks. */
  onChange: (tasks: BackgroundTasks) => void;
};

type Tracked = Omit<BackgroundTask, "hasOutput"> & {
  key: string;
  toolCallId?: string;
  outputPath?: string;
  /** Predicted path for a running Claude command monitor before the adapter reports `outputPath`. */
  liveOutputPath?: string;
  /** True after the user asked Birdsong to stop this task, to distinguish user stops from timeouts. */
  stopRequested?: boolean;
  unwatch?: () => void;
};

/** Finished tasks a long turn keeps listed. */
const MAX_FINISHED = 20;
const MAX_NAME = 200;

/** The commands one agent session runs in the background. A finished one stays listed until cleared or the next message. */
export class BackgroundTasks {
  /** By the agent's own id, oldest first. */
  private readonly tasks = new Map<string, Tracked>();
  /** Background tool calls that never became a task here: their end is unknown, so the agent has to stay open. */
  private readonly untracked = new Set<string>();
  /** Input details from Monitor tool calls, keyed by tool call id, in case they arrive before or after spawn. */
  private readonly monitors = new Map<string, MonitorInput>();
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
      kind: task.kind,
      target: task.target,
      webSocket: task.webSocket,
      expiresAt: task.expiresAt,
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
    if (this.deps.cwd !== null && update.outputPath) {
      task.outputPath = update.outputPath;
      task.liveOutputPath = undefined;
    }
    // An agent may correct how a task ended.
    const nextState = update.type === "ended" ? resolveEndState(task, update.state) : task.state;
    if (task.state !== nextState) this.end(task, nextState);
    else if (hadOutput === this.hasOutput(task)) return;
    this.changed();
  }

  /** A live tool call as it stands after an update, and the update itself. */
  noteToolCall(tool: acp.ToolCallUpdate, update: acp.ToolCallUpdate): void {
    const { toolCallId, status } = update;
    const before = this.byToolCall(toolCallId);
    const hadOutput = !!before && this.hasOutput(before);
    const monitor = readMonitorInput(tool, update);
    if (monitor) this.monitors.set(toolCallId, monitor);
    this.outputs.note(update);
    const reported = readToolCallTask(tool, update);
    if (reported) this.apply(reported);
    const task = this.byToolCall(toolCallId);
    if (task) {
      const monitorChanged = monitor ? this.applyMonitor(task, monitor) : false;
      if (monitorChanged) this.probeLiveOutput(task);
      if (task === before && (monitorChanged || hadOutput !== this.hasOutput(task))) this.changed();
      return;
    }
    if (status === "completed" || status === "failed") this.outputs.drop(toolCallId);
    if (status === "failed") this.untracked.delete(toolCallId);
    else if (!this.announced && startsBackgroundWork(update)) this.untracked.add(toolCallId);
  }

  /** Finished tasks leave the list, when the user clears them or sends the next message. */
  clearFinished(): void {
    const dropped = this.dropFinished(0);
    // Still report when empty so a fresh agent clears finished tasks left by an earlier reaped one.
    if (dropped || !this.tasks.size) this.deps.onChange(this);
  }

  /** Remove one finished task from the list; false when it is still running. */
  clear(id: string): boolean {
    const task = this.byId(id);
    if (!task) return true;
    if (task.state === "running") return false;
    this.remove(task);
    this.deps.onChange(this);
    return true;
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
    if (task.kind === "monitor" && task.webSocket) return "";
    const path = task.outputPath ?? task.liveOutputPath;
    return path ? readOutputFile(path) : this.outputs.text(task.toolCallId);
  }

  /** False when the agent did not stop it, such as when it had already ended. */
  async stop(id: string): Promise<boolean> {
    const task = this.byId(id);
    const connection = this.deps.connection();
    const sessionId = this.deps.sessionId();
    if (!task?.canStop || task.state !== "running" || !connection || !sessionId) return false;
    task.stopRequested = true;
    try {
      const stopped = await stopBackgroundTask(connection, this.deps.agent, sessionId, task.key);
      if (!stopped) task.stopRequested = false;
      return stopped;
    } catch (error) {
      task.stopRequested = false;
      throw error;
    }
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
    const monitor = update.toolCallId ? this.monitors.get(update.toolCallId) : undefined;
    if (monitor) this.applyMonitor(task, monitor);
    if (this.deps.cwd === null) task.outputPath = undefined;
    else if (pid !== undefined) task.unwatch = watchProcessExit(pid, () => this.apply({ type: "ended", key, state: "completed" }));
    this.tasks.set(key, task);
    this.probeLiveOutput(task);
    this.changed();
  }

  private applyMonitor(task: Tracked, monitor: MonitorInput): boolean {
    const webSocket = monitor.webSocket || undefined;
    const expiresAt = monitor.timeoutMs !== undefined ? task.startedAt + monitor.timeoutMs : task.expiresAt;
    const changed = task.kind !== "monitor" || task.target !== monitor.target || task.webSocket !== webSocket || task.expiresAt !== expiresAt;
    task.kind = "monitor";
    task.target = monitor.target;
    task.webSocket = webSocket;
    task.expiresAt = expiresAt;
    if (webSocket) task.liveOutputPath = undefined;
    return changed;
  }

  private probeLiveOutput(task: Tracked): void {
    const sessionId = this.deps.sessionId();
    if (this.deps.cwd === null || !sessionId || this.deps.agent !== "claude" || task.kind !== "monitor" || task.webSocket || task.outputPath || task.liveOutputPath) return;
    void claudeTaskOutputPath(this.deps.cwd, sessionId, task.key).then((livePath) => {
      if (!livePath || this.tasks.get(task.key) !== task || task.outputPath || task.webSocket) return;
      const hadOutput = this.hasOutput(task);
      task.liveOutputPath = livePath;
      if (!hadOutput) this.changed();
    });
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

  private dropFinished(keep: number): boolean {
    const finished = [...this.tasks.values()].filter((task) => task.state !== "running");
    const toDrop = finished.slice(0, Math.max(0, finished.length - keep));
    for (const task of toDrop) this.remove(task);
    return toDrop.length > 0;
  }

  private remove(task: Tracked): void {
    this.tasks.delete(task.key);
    if (task.toolCallId) {
      this.outputs.drop(task.toolCallId);
      this.monitors.delete(task.toolCallId);
    }
  }

  private hasOutput(task: Tracked): boolean {
    if (task.kind === "monitor" && task.webSocket) return false;
    return !!task.outputPath || !!task.liveOutputPath || this.outputs.has(task.toolCallId);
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

/** Claude reports timeouts and user stops identically as "stopped", so infer timeouts near the deadline without a Stop click. */
function resolveEndState(task: Tracked, reported: Exclude<BackgroundTask["state"], "running">): BackgroundTask["state"] {
  if (reported === "stopped" && task.kind === "monitor" && !task.stopRequested && task.expiresAt !== undefined && Date.now() >= task.expiresAt - 5_000) {
    return "expired";
  }
  return reported;
}
