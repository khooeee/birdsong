import type { CreateSessionInput } from "../../shared/createSessionInput";
import type { Session } from "../../shared/session";
import type { WorkflowPromptStep } from "../../shared/workflow";
import { workflowStepLabel } from "../../shared/workflowStepLabel";
import type { ManagedSession } from "../sessions/ManagedSession";
import { promptSession } from "../sessions/promptSession";
import type { SessionDeps } from "../sessions/SessionDeps";
import { stepPrompt } from "./stepPrompt";
import type { WorkflowRun } from "./WorkflowRun";

type Host = {
  createSession: (input: CreateSessionInput) => Promise<Session>;
  closeSession: (sessionId: string) => Promise<void>;
};

/** Send a step's prompt, to the workflow's session (behind any running turn) or a new one. */
export async function sendPromptStep(
  deps: SessionDeps, host: Host, session: ManagedSession, run: WorkflowRun, step: WorkflowPromptStep, isCurrent: () => boolean,
  revision?: { sessionId: string; result: string },
): Promise<void> {
  if (revision && deps.state.sessions.has(revision.sessionId)) {
    run.sessionId = revision.sessionId;
  } else if (step.agent) {
    const worker = await host.createSession({
      agent: step.agent,
      modelValue: step.modelValue,
      effortValue: step.effortValue,
      speedValue: step.speedValue,
      cwd: session.cwd,
      cron: session.cron,
      title: `${run.workflow.name}: ${workflowStepLabel(step)}`,
      pin: step.pin ?? true,
      mcpServersOff: session.mcpServersOff ?? [],
    });
    // Stopped or skipped while the agent was starting.
    if (!isCurrent()) return host.closeSession(worker.id);
    if (worker.status === "error") throw new Error(worker.error ?? "The new session couldn't start.");
    run.sessionId = worker.id;
  }
  run.turnId = await promptSession(deps, run.sessionId, stepPrompt(run, step, revision?.result), { queue: true });
}
