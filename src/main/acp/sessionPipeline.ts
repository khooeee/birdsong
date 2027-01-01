import { randomUUID } from "node:crypto";
import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { AgentKind } from "../../shared/agentKind";
import type { AgentQuestion } from "../../shared/agentQuestion";
import type { SessionModelConfig, SlashCommand } from "../../shared/session";
import type { TranscriptTurn } from "../../shared/transcript";
import type { AcpSession } from "./session";
import type { SessionCallbacks } from "./SessionCallbacks";
import { BackgroundTasks } from "./backgroundTasks/BackgroundTasks";
import { PendingPermissions } from "./PendingPermissions";
import { PendingQuestions } from "./PendingQuestions";
import { askUserQuestion } from "./askUserQuestion";
import { KiloTitleWorkaround } from "./KiloTitleWorkaround";
import { AGENT_PRESETS } from "./presets";
import { PromptRunner } from "./PromptRunner";
import { SessionConfigOptions } from "./SessionConfigOptions";
import { SessionOutput } from "./SessionOutput";
import { SessionUpdateRouter } from "./SessionUpdateRouter";
import { TurnBuilder } from "./TurnBuilder";
import { USAGE_LIMIT_RESOLVERS } from "./usageLimitResolvers";

type Deps = {
  id: string;
  agent: AgentKind;
  cwd: string;
  remote: boolean;
  modelConfig?: SessionModelConfig;
  owner: AcpSession;
  /** The adopted callbacks, read on each call so a warm session can rebind them. */
  sessionCallbacks: () => SessionCallbacks;
  /** Same callbacks, plus slash-command watchers. */
  callbacks: () => SessionCallbacks;
  connection: () => acp.ClientConnection | null;
  sessionId: () => string | null;
  isDisposed: () => boolean;
  hasBirdsongTools: () => boolean;
  slashCommands: () => readonly SlashCommand[];
  showUpdates: () => void;
  renewSession: () => Promise<void>;
  mirroring: () => boolean;
  setMirrorUpdates: (value: boolean) => void;
};

/** Turns, prompts, questions, permission requests, and update routing for one AcpSession. */
export function sessionPipeline(deps: Deps) {
  const sessionCallbacks = deps.sessionCallbacks;
  const questions = new PendingQuestions((question) => sessionCallbacks().onQuestion?.(question));
  const permissions = new PendingPermissions((request) => sessionCallbacks().onPermissionRequest?.(request));
  // Lifecycle emits must reach the UI; only gate streamed load/resume replay below.
  const turns = new TurnBuilder((turn: TranscriptTurn) => sessionCallbacks().onTurn(turn));
  // Remote tool paths and PIDs never identify files or processes on this computer.
  const localCwd = deps.remote ? null : deps.cwd;
  const backgroundTasks = new BackgroundTasks({
    agent: deps.agent,
    cwd: localCwd,
    connection: deps.connection,
    sessionId: deps.sessionId,
    onChange: (tasks) => sessionCallbacks().onBackgroundTasks?.(tasks),
  });
  const output = new SessionOutput(deps.agent, localCwd, (item, replaceId) => {
    if (!deps.mirroring()) return;
    turns.apply(item, replaceId);
  }, (tool, update) => {
    if (!deps.mirroring()) return;
    backgroundTasks.noteToolCall(tool, update);
    sessionCallbacks().onToolCall?.(tool);
  });
  const config = new SessionConfigOptions({
    agent: deps.agent,
    connection: deps.connection,
    sessionId: deps.sessionId,
    onModelConfig: (config) => sessionCallbacks().onModelConfig(config),
    pinned: AGENT_PRESETS[deps.agent].pinnedConfig,
  }, deps.modelConfig);
  const noteSystem = (text: string, turnId?: string) => {
    if (deps.isDisposed() || !deps.mirroring()) return;
    turns.apply({ id: randomUUID(), role: "system", text, at: Date.now() }, undefined, turnId);
  };
  const ask = (question: AgentQuestion, signal?: AbortSignal, keepAfterTurn = false) =>
    askUserQuestion(
      { questions, noteSystem, cronRun: () => sessionCallbacks().cronRun?.() ?? false }, question, signal, keepAfterTurn,
    );
  const finishPending = (status: string) => {
    if (status === "status unavailable") questions.cancelAtTurnEnd();
    else questions.cancel();
    permissions.cancel();
    output.finish(status);
    updates.subagents.finish();
  };
  const kiloTitle = deps.agent === "kilo" ? new KiloTitleWorkaround({
    cwd: deps.cwd,
    connection: deps.connection,
    sessionId: deps.sessionId,
    isDisposed: deps.isDisposed,
    onTitle: (title) => sessionCallbacks().onTitle(title),
  }) : null;
  const runner = new PromptRunner({
    agent: deps.agent,
    turns,
    output,
    questions,
    permissions,
    callbacks: deps.sessionCallbacks,
    connection: deps.connection,
    sessionId: deps.sessionId,
    hasBirdsongTools: deps.hasBirdsongTools,
    slashCommands: deps.slashCommands,
    isDisposed: deps.isDisposed,
    showUpdates: deps.showUpdates,
    renewSession: deps.renewSession,
    finishPending,
    noteSystem,
    usageLimitResume: USAGE_LIMIT_RESOLVERS[deps.agent],
    onTurnEnd: () => void kiloTitle?.turnEnded(),
    worksUnprompted: deps.agent === "claude",
  });
  const updates = new SessionUpdateRouter({
    agent: deps.agent,
    cwd: localCwd,
    turns,
    output,
    backgroundTasks,
    callbacks: deps.callbacks,
    mirroring: deps.mirroring,
    applyThreadStatus: (status) => runner.applyThreadStatus(status),
    startAutonomousTurn: (id) => runner.startAutonomousTurn(id),
    endAutonomousTurn: (id, state, summary) => runner.endAutonomousTurn(id, state, summary),
    endReplay: () => {
      if (deps.mirroring()) return;
      output.reset();
      deps.setMirrorUpdates(true);
    },
    onConfigOptions: (options) => config.note(options),
    onNotice: (notice) => {
      // Stop confirmations already show on the task row.
      if (notice.title === "Task stopped by user") return;
      const detail = notice.description?.trim();
      noteSystem(detail ? `${notice.title}: ${detail}` : notice.title);
    },
    owner: deps.owner,
  });
  /** Work that may outlive the turn: a background command, which stops with the agent process, or a live subagent. */
  const worksInBackground = () => backgroundTasks.mayBeRunning || updates.subagents.hasLive();
  return { questions, ask, permissions, output, turns, runner, config, updates, finishPending, noteSystem, backgroundTasks, worksInBackground };
}
