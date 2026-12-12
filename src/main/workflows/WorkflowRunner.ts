import type { CreateSessionInput } from "../../shared/createSessionInput";
import { errorMessage } from "../../shared/errorMessage";
import { orList } from "../../shared/orList";
import { pullRequestUrlsIn } from "../../shared/pullRequestUrlsIn";
import type { Session } from "../../shared/session";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import type { Workflow } from "../../shared/workflow";
import { workflowStepLabel } from "../../shared/workflowStepLabel";
import { addSessionNotice } from "../sessions/addSessionNotice";
import type { ManagedSession } from "../sessions/ManagedSession";
import { sameSnoozeTrigger } from "../sessions/sameSnoozeTrigger";
import type { SessionDeps } from "../sessions/SessionDeps";
import type { SessionSnoozes } from "../sessions/SessionSnoozes";
import type { SnoozeEnd } from "../sessions/snoozeEndedNotice";
import { enterStep } from "./enterStep";
import { nextPosition } from "./nextPosition";
import { sendPromptStep } from "./sendPromptStep";
import { startWaitStep } from "./startWaitStep";
import { stepAt } from "./stepAt";
import { waitResult } from "./waitResult";
import type { WorkflowPosition } from "./WorkflowPosition";
import type { WorkflowRun } from "./WorkflowRun";

type Host = {
  snoozes: () => Pick<SessionSnoozes, "snooze" | "snoozeForPullRequest" | "cancel">;
  createSession: (input: CreateSessionInput) => Promise<Session>;
  closeSession: (sessionId: string) => Promise<void>;
};

/** How a step ended. */
type Ended = { outcome?: string; result?: string; skipped?: boolean };

/**
 * Runs workflows, each in its own session, one step at a time. Agents say when a prompt step is done and how it ended
 * (`finish_step`); Birdsong only matches that outcome to pick the next step.
 */
export class WorkflowRunner {
  constructor(private readonly deps: SessionDeps, private readonly host: Host) {}

  /** Start a workflow in a session. `input` fills `{{input}}`. */
  async start(sessionId: string, workflow: Workflow, input: string): Promise<void> {
    const session = this.deps.state.sessions.get(sessionId);
    const at = enterStep(workflow.steps, 0, undefined);
    if (!session || !at) throw new Error("The workflow can't start in this session.");
    await this.enter(session, { workflow, input, at, previous: "", done: [], sessionId });
  }

  /** `finish_step`: the agent doing a step says it is done. Throws with what it should do instead. */
  finishStep(callerId: string, outcome: unknown, result: unknown): string {
    const session = this.ownerOf(callerId);
    const run = session?.workflowRun;
    const step = run && stepAt(run.workflow.steps, run.at);
    if (!session || !run || step?.kind !== "prompt") throw new Error("This session has no workflow step to finish.");
    if (run.error) throw new Error("The workflow is paused until the user picks what to do next.");
    if (!this.delivered(run)) throw new Error("The next step hasn't started. End your turn, and Birdsong sends it.");
    if (step.needsOk && !run.replied) {
      throw new Error("This step needs the user's OK. Show them the result and end your turn; call again once they approve.");
    }
    const choices = step.outcomes ?? [];
    if (choices.length && !choices.includes(String(outcome))) throw new Error(`outcome must be ${orList(choices)}`);
    void this.advance(session, run, {
      outcome: choices.length ? String(outcome) : undefined,
      result: typeof result === "string" ? result.trim() : "",
    }).catch((error) => console.warn("[workflow] Could not move on:", error));
    return "Step done. End your turn now; Birdsong carries on with the workflow.";
  }

  /** The user sent a message or answered a question, which lets a step that needs their OK finish. */
  noteReply(sessionId: string): void {
    const run = this.ownerOf(sessionId)?.workflowRun;
    if (!run || run.replied) return;
    run.replied = true;
    this.changed();
  }

  /** A snooze ended. If a workflow was waiting on it, returns what carries the workflow on. */
  waitEnded(session: ManagedSession, snooze: SessionSnooze, end: SnoozeEnd): (() => Promise<void>) | undefined {
    const run = session.workflowRun;
    if (!run?.wait || !sameSnoozeTrigger(run.wait, snooze)) return undefined;
    return () => this.advance(session, run, waitResult(snooze, end));
  }

  /** Move on without the current step, or past a Repeat that ran out of rounds. */
  async skip(sessionId: string): Promise<void> {
    const { session, run } = this.find(sessionId);
    await this.cancelWait(session, run);
    await this.advance(session, run, { skipped: true });
  }

  /** Run the current step again, or a Repeat that ran out of rounds from its first. */
  async retry(sessionId: string): Promise<void> {
    const { session, run } = this.find(sessionId);
    await this.cancelWait(session, run);
    await this.enter(session, { ...run, at: run.outOfRounds ? { step: run.at.step, inner: 0, round: 1 } : run.at });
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
    const next: WorkflowPosition | "out of rounds" | undefined = run.outOfRounds
      ? enterStep(steps, run.at.step + 1, run.outcome)
      : nextPosition(steps, run.at, outcome, run.outcome);
    const step = stepAt(steps, run.at);
    const done = run.outOfRounds
      ? run.done
      : [...run.done, { label: workflowStepLabel(step), outcome, round: run.at.round, skipped }];
    const ended: WorkflowRun = {
      ...run,
      done,
      outcome: outcome ?? run.outcome,
      previous: result ?? run.previous,
      pullRequestUrl: pullRequestUrlsIn(result ?? "").at(-1) ?? run.pullRequestUrl,
    };
    if (next === "out of rounds") {
      session.workflowRun = { ...ended, outOfRounds: true };
      const group = steps[run.at.step];
      return this.pause(session, session.workflowRun, group?.kind === "repeat"
        ? `Ran ${group.max} times without ending as "${group.until}".` : "The Repeat ran out of rounds.");
    }
    if (next) return this.enter(session, { ...ended, at: next });
    session.workflowRun = undefined;
    this.changed();
    // A last step in this session reports itself, as any finished turn does.
    if (step.kind === "prompt" && run.sessionId === session.id) return;
    await addSessionNotice(this.deps, session.id, `✅ Workflow finished: ${run.workflow.name}`);
  }

  /** Begin the step at `from.at`, with nothing left over from the one before. */
  private async enter(session: ManagedSession, from: WorkflowRun): Promise<void> {
    const { workflow, input, at, previous, outcome, pullRequestUrl, done } = from;
    const run: WorkflowRun = {
      workflow, input, at, previous, outcome, pullRequestUrl, done, sessionId: session.id, starting: true,
    };
    session.workflowRun = run;
    this.changed();
    const step = stepAt(workflow.steps, at);
    try {
      if (step.kind === "wait") await startWaitStep(this.host.snoozes(), session, run, step);
      else await sendPromptStep(this.deps, this.host, session, run, step, () => this.current(session, run));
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
    const snooze = wait && session.snoozes?.find((pending) => sameSnoozeTrigger(pending, wait));
    if (snooze) await this.host.snoozes().cancel(session.id, snooze.id);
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
