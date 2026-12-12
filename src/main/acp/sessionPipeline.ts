import { randomUUID } from "node:crypto";
import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { AgentKind } from "../../shared/agentKind";
import type { AgentQuestion } from "../../shared/agentQuestion";
import type { PlanningMode } from "../../shared/planningMode";
import type { SessionModelConfig, SlashCommand } from "../../shared/session";
import type { TranscriptTurn } from "../../shared/transcript";
import type { AcpSession } from "./session";
import type { SessionCallbacks } from "./SessionCallbacks";
import { PendingPermissions } from "./PendingPermissions";
import { PendingQuestions } from "./PendingQuestions";
import { askUserQuestion } from "./askUserQuestion";
import { AGENT_PRESETS } from "./presets";
import { PromptRunner } from "./PromptRunner";
import { SessionPlanning } from "./SessionPlanning";
import { SessionConfigOptions } from "./SessionConfigOptions";
import { SessionOutput } from "./SessionOutput";
import { SessionUpdateRouter } from "./SessionUpdateRouter";
import { TurnBuilder } from "./TurnBuilder";
import { USAGE_LIMIT_RESOLVERS } from "./usageLimitResolvers";

type Deps = {
  id: string;
  agent: AgentKind;
  cwd: string;
  modelConfig?: SessionModelConfig;
  savedPlanningMode?: PlanningMode;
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
  const output = new SessionOutput(deps.agent, deps.cwd, (item, replaceId) => {
    if (!deps.mirroring()) return;
    turns.apply(item, replaceId);
  }, (tool) => {
    if (deps.mirroring()) sessionCallbacks().onToolCall?.(tool);
  });
  const config = new SessionConfigOptions({
    connection: deps.connection,
    sessionId: deps.sessionId,
    onModelConfig: (config) => sessionCallbacks().onModelConfig(config),
    onPlanningMode: (available, mode) => sessionCallbacks().onPlanningMode?.(available, mode),
    pinned: AGENT_PRESETS[deps.agent].pinnedConfig,
  }, deps.modelConfig, deps.savedPlanningMode);
  const planning = new SessionPlanning(deps.agent, config.planning, turns, deps.sessionId);
  const noteSystem = (text: string, turnId?: string) => {
    if (deps.isDisposed() || !deps.mirroring()) return;
    turns.apply({ id: randomUUID(), role: "system", text, at: Date.now() }, undefined, turnId);
  };
  const ask = (question: AgentQuestion, signal?: AbortSignal) =>
    askUserQuestion({ questions, noteSystem, cronRun: () => sessionCallbacks().cronRun?.() ?? false }, question, signal);
  const finishPending = (status: string) => {
    questions.cancel();
    permissions.cancel();
    output.finish(status);
    updates.subagents.finish();
  };
  const runner = new PromptRunner({
    turns,
    output,
    questions,
    permissions,
    planning,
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
    worksUnprompted: deps.agent === "claude",
  });
  const updates = new SessionUpdateRouter({
    agent: deps.agent,
    cwd: deps.cwd,
    turns,
    output,
    planning,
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
    onCurrentMode: (modeId) => config.planning.noteCurrentMode(modeId),
    owner: deps.owner,
  });
  return { questions, ask, permissions, output, turns, runner, config, planning, updates, finishPending, noteSystem };
}
