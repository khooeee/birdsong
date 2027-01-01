import { randomUUID } from "node:crypto";
import type { CreateSessionInput } from "../../shared/createSessionInput";
import { errorMessage } from "../../shared/errorMessage";
import { githubPullRequest } from "../../shared/githubPullRequest";
import { orList } from "../../shared/orList";
import { pullRequestUrlsIn } from "../../shared/pullRequestUrlsIn";
import type { Session } from "../../shared/session";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import type { Workflow } from "../../shared/workflow";
import { parseQuestionReply } from "../acp/parseQuestionReply";
import { githubHosts } from "../github/githubHosts";
import { workflowStepLabel } from "../../shared/workflowStepLabel";
import { addSessionNotice } from "../sessions/addSessionNotice";
import type { ManagedSession } from "../sessions/ManagedSession";
import { sameSnoozeTrigger } from "../sessions/sameSnoozeTrigger";
import type { SessionDeps } from "../sessions/SessionDeps";
import type { SessionSnoozes } from "../sessions/SessionSnoozes";
import type { SnoozeEnd } from "../sessions/snoozeEndedNotice";
import { checkWorkflowInput } from "./checkWorkflowInput";
import { enterStep } from "./enterStep";
import { nextPosition } from "./nextPosition";
import { repeatPauseReason } from "./repeatPauseReason";
import { sendPromptStep } from "./sendPromptStep";
import { startWaitStep } from "./startWaitStep";
import { stepAt } from "./stepAt";
import { waitResult } from "./waitResult";
import type { WorkflowNext } from "./WorkflowNext";
import type { WorkflowRun } from "./WorkflowRun";
import { workflowApprovalQuestion } from "./workflowApprovalQuestion";

type Host = {
  snoozes: () => Pick<SessionSnoozes, "snooze" | "snoozeForPullRequest" | "cancel">;
  createSession: (input: CreateSessionInput) => Promise<Session>;
  closeSession: (sessionId: string) => Promise<void>;
};

/** How a step ended. */
type Ended = { outcome?: string; result?: string; skipped?: boolean };

/**
 * Runs workflows, each in its own session, one step at a time. Agents say when a prompt step is done and how it ended
 * (`finish_step`); Birdsong asks for any required approval before routing on that outcome.
 */
export class WorkflowRunner {
  constructor(private readonly deps: SessionDeps, private readonly host: Host) {}

  /** Start a workflow in a session. `input` fills `{{input}}`. */
  async start(sessionId: string, workflow: Workflow, input: string): Promise<void> {
    const session = this.deps.state.sessions.get(sessionId);
    const next = enterStep(workflow.steps, [0], undefined, undefined);
    if (session?.sandbox) throw new Error("Workflows are unavailable for sandbox sessions.");
    if (!session || !next) throw new Error("The workflow can't start in this session.");
    await this.go(session, { workflow, input, at: next.at, previous: "", done: [], sessionId }, next);
  }

  /** Start a saved workflow in a session that is already open. Its first step waits behind any running turn. */
  async startSaved(sessionId: string, name: string, input: string): Promise<void> {
    const session = this.deps.state.sessions.get(sessionId);
    if (!session) throw new Error("Session not found");
    if (!name.trim()) throw new Error("Choose a workflow to run.");
    const workflow = await checkWorkflowInput({ workflow: name, mcpServersOff: session.mcpServersOff ?? [] });
    if (!workflow) throw new Error("Choose a workflow to run.");
    if (session.workflowRun) throw new Error("This session is already running a workflow. Stop it first.");
    // finish_step finds a run by the session doing its step, so that session can't own a second run.
    if (this.ownerOf(sessionId)) throw new Error("This session is doing a step of another workflow.");
    await this.start(sessionId, workflow, input.trim());
  }

  /** `finish_step`: the agent doing a step says it is done. Throws with what it should do instead. */
  finishStep(callerId: string, outcome: unknown, result: unknown): string {
    const session = this.ownerOf(callerId);
    const run = session?.workflowRun;
    const step = run && stepAt(run.workflow.steps, run.at);
    if (!session || !run || step?.kind !== "prompt") throw new Error("This session has no workflow step to finish.");
    if (run.error) throw new Error("The workflow is paused until the user picks what to do next.");
    if (!this.delivered(run)) throw new Error("The next step hasn't started. End your turn, and Birdsong sends it.");
    if (run.approval) throw new Error("This result is already waiting for the user's approval. End your turn.");
    const choices = step.outcomes ?? [];
    if (choices.length && !choices.includes(String(outcome))) throw new Error(`outcome must be ${orList(choices)}`);
    const ended = {
      outcome: choices.length ? String(outcome) : undefined,
      result: typeof result === "string" ? result.trim() : "",
    };
    if (step.needsOk) {
      if (!ended.result) throw new Error("Include a short result for the user to review.");
      const approval = { ...ended, requestId: randomUUID() };
      run.approval = approval;
      const question = workflowApprovalQuestion(run.workflow.name, approval);
      this.changed();
      this.deps.state.send("question:asked", { sessionId: session.id, question });
      this.deps.state.observer?.questionAsked(session.id, question);
      return "Result submitted for approval. End your turn and let Birdsong handle the decision.";
    }
    void this.advance(session, run, ended).catch((error) => console.warn("[workflow] Could not move on:", error));
    return "Step done. End your turn now; Birdsong carries on with the workflow.";
  }

  /** Handle a workflow decision, or leave an unrelated request to the agent's question handler. */
  answerApproval(sessionId: string, requestId: string, raw: unknown): boolean | undefined {
    const session = this.deps.state.sessions.get(sessionId);
    const run = session?.workflowRun;
    const approval = run?.approval;
    if (!session || !run || approval?.requestId !== requestId) return undefined;
    const reply = parseQuestionReply(workflowApprovalQuestion(run.workflow.name, approval), raw);
    if (reply?.action !== "accept") return false;

    const next = reply.content.decision === "approve"
      ? this.advance(session, run, approval)
      : this.enter(session, run, { sessionId: run.sessionId, result: approval.result });
    void next.catch((error) => console.warn("[workflow] Could not handle the approval:", error));
    return true;
  }

  /** A snooze ended. If a workflow was waiting on it, returns what carries the workflow on. */
  waitEnded(session: ManagedSession, snooze: SessionSnooze, end: SnoozeEnd): (() => Promise<void>) | undefined {
    const run = session.workflowRun;
    if (!run?.wait || !sameSnoozeTrigger(run.wait, snooze)) return undefined;
    return () => this.advance(session, run, waitResult(snooze, end));
  }

  /** Move on without the current step, or past the Repeat the run paused at. */
  async skip(sessionId: string): Promise<void> {
    const { session, run } = this.find(sessionId);
    const step = stepAt(run.workflow.steps, run.at);
    if (step.kind === "prompt" && step.needsOk) {
      throw new Error("This step requires approval. You can retry or stop the workflow.");
    }
    await this.cancelWait(session, run);
    await this.advance(session, run, { skipped: true });
  }

  /** Run the current step again, or the Repeat the run paused at from its first round. */
  async retry(sessionId: string): Promise<void> {
    const { session, run } = this.find(sessionId);
    await this.cancelWait(session, run);
    if (!this.current(session, run)) return;
    // Entering a Repeat always finds a step or pauses there again.
    const next = run.pausedAtRepeat ? enterStep(run.workflow.steps, run.at.path, undefined, run.outcome) : undefined;
    await this.go(session, { ...run, at: next?.at ?? run.at }, next);
  }

  /** End the run. A turn in progress carries on. */
  async stop(sessionId: string): Promise<void> {
    const { session, run } = this.find(sessionId);
    session.workflowRun = undefined;
    await this.cancelWait(session, run);
    this.changed();
  }

  private async advance(session: ManagedSession, run: WorkflowRun, { outcome, result, skipped }: Ended): Promise<void> {
    // Ended twice, or stopped in the meantime.
    if (!this.current(session, run)) return;
    const { steps } = run.workflow;
    const next = run.pausedAtRepeat
      ? nextPosition(steps, { path: run.at.path }, undefined, run.outcome)
      : nextPosition(steps, run.at, outcome, run.outcome);
    const step = stepAt(steps, run.at);
    const done = run.pausedAtRepeat
      ? run.done
      : [...run.done, { label: workflowStepLabel(step), outcome, round: run.at.round, skipped }];
    const ended: WorkflowRun = {
      ...run,
      approval: undefined,
      done,
      outcome: outcome ?? run.outcome,
      previous: result ?? run.previous,
      pullRequestUrl: pullRequestUrlsIn(result ?? "").findLast((url) => githubHosts.includes(githubPullRequest(url)))
        ?? run.pullRequestUrl,
    };
    if (next) return this.go(session, { ...ended, at: next.at }, next);
    session.workflowRun = undefined;
    this.changed();
    // A last prompt normally reports itself. Approval may come well after that turn finishes.
    if (step.kind === "prompt" && run.sessionId === session.id && !run.approval) return;
    await addSessionNotice(this.deps, session.id, `✅ Workflow finished: ${run.workflow.name}`);
  }

  /** Begin the step at `run.at`, or pause at the Repeat there when `next` says to. */
  private async go(session: ManagedSession, run: WorkflowRun, next: WorkflowNext | undefined): Promise<void> {
    if (!next?.pause) return this.enter(session, run);
    session.workflowRun = { ...run, approval: undefined, pausedAtRepeat: true };
    await this.pause(session, session.workflowRun, repeatPauseReason(run.workflow.steps, next, run.outcome));
  }

  /** Begin the step at `from.at`, with nothing left over from the one before. */
  private async enter(
    session: ManagedSession, from: WorkflowRun, revision?: { sessionId: string; result: string },
  ): Promise<void> {
    const { workflow, input, at, previous, outcome, pullRequestUrl, done } = from;
    const run: WorkflowRun = {
      workflow, input, at, previous, outcome, pullRequestUrl, done, sessionId: session.id, starting: true,
    };
    session.workflowRun = run;
    this.changed();
    const step = stepAt(workflow.steps, at);
    try {
      if ("steps" in step) throw new Error("The workflow can't run a group as a step.");
      if (step.kind === "wait") await startWaitStep(this.host.snoozes(), session, run, step);
      else await sendPromptStep(this.deps, this.host, session, run, step, () => this.current(session, run), revision);
    } catch (error) {
      if (this.current(session, run)) await this.pause(session, run, errorMessage(error));
    } finally {
      run.starting = undefined;
      this.changed();
    }
  }

  private async pause(session: ManagedSession, run: WorkflowRun, reason: string): Promise<void> {
    run.error = reason;
    this.changed();
    await addSessionNotice(this.deps, session.id, `⚠️ ${run.workflow.name} paused: ${reason}`);
  }

  /** Cancelling wakes the session, so only do it when the run's own snooze is pending. */
  private async cancelWait(session: ManagedSession, run: WorkflowRun): Promise<void> {
    const { wait } = run;
    run.wait = undefined;
    if (wait && session.snooze && sameSnoozeTrigger(session.snooze, wait)) await this.host.snoozes().cancel(session.id);
  }

  /** Whether the step's prompt has reached its agent. One waiting behind the last step's turn hasn't. */
  private delivered(run: WorkflowRun): boolean {
    if (!run.turnId) return false;
    const turn = this.deps.state.transcripts.get(run.sessionId)?.find(({ id }) => id === run.turnId);
    return !turn?.user?.queued;
  }

  private current(session: ManagedSession, run: WorkflowRun): boolean {
    return session.workflowRun === run && this.deps.state.sessions.get(session.id) === session;
  }

  /** The session running the workflow that `workerId` is doing a step of. */
  private ownerOf(workerId: string): ManagedSession | undefined {
    return [...this.deps.state.sessions.values()].find(({ workflowRun }) => workflowRun?.sessionId === workerId);
  }

  private find(sessionId: string): { session: ManagedSession; run: WorkflowRun } {
    const session = this.deps.state.sessions.get(sessionId);
    if (!session?.workflowRun) throw new Error("This session isn't running a workflow.");
    return { session, run: session.workflowRun };
  }

  private changed(): void {
    this.deps.state.emitSessions();
    this.deps.persistence.queuePersist();
  }
}
