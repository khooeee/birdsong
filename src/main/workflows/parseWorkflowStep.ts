import { randomUUID } from "node:crypto";
import { isAgentKind } from "../../shared/agentKind";
import { isRecord } from "../../shared/isRecord";
import { readNameList } from "../../shared/readNameList";
import type { WorkflowActionStep, WorkflowStep, WorkflowWaitStep } from "../../shared/workflow";
import { WORKFLOW_WAITS } from "../../shared/workflowWaits";
import { parseModelChoices } from "../sessions/parseModelChoices";

const MAX_ROUNDS = 50;

/** Validate one step. Groups hold prompts and waits, never other groups. */
export function parseWorkflowStep(value: unknown): WorkflowStep {
  if (!isRecord(value)) throw new Error("expected an object");
  if (value.kind !== "if" && value.kind !== "repeat") return parseActionStep(value);
  if (!Array.isArray(value.steps) || !value.steps.length) throw new Error("the group needs at least one step");
  const steps = value.steps.map(parseActionStep);
  if (value.kind === "if") {
    return { id: stepId(value), kind: "if", outcome: text(value.outcome, "choose the outcome to match"), steps };
  }
  const max = Number(value.max);
  if (!Number.isInteger(max) || max < 1 || max > MAX_ROUNDS) throw new Error(`max must be 1 to ${MAX_ROUNDS}`);
  return { id: stepId(value), kind: "repeat", until: text(value.until, "choose the outcome to repeat until"), max, steps };
}

function parseActionStep(value: unknown): WorkflowActionStep {
  if (!isRecord(value)) throw new Error("expected an object");
  const id = stepId(value);
  if (value.kind === "wait") {
    const until = value.until;
    if (!isWait(until)) throw new Error(`unknown snooze condition ${JSON.stringify(until)}`);
    if (until !== "time") return { id, kind: "wait", until };
    const minutes = Number(value.minutes);
    if (!(minutes > 0)) throw new Error("minutes must be more than 0");
    return { id, kind: "wait", until, minutes };
  }
  if (value.kind !== "prompt") throw new Error(`unknown step ${JSON.stringify(value.kind)}`);
  if (value.agent !== undefined && !isAgentKind(value.agent)) throw new Error(`unknown agent ${JSON.stringify(value.agent)}`);
  if (!value.agent && (value.modelValue !== undefined || value.effortValue !== undefined)) {
    throw new Error("model and effort require a new agent session");
  }
  return {
    id,
    kind: "prompt",
    prompt: text(value.prompt, "prompt is required"),
    agent: value.agent,
    pin: typeof value.pin === "boolean" ? value.pin : undefined,
    ...parseModelChoices(value),
    outcomes: readNameList(value.outcomes),
    needsOk: value.needsOk === true || undefined,
  };
}

/** Steps written by hand need no id. */
function stepId({ id }: Record<string, unknown>): string {
  return typeof id === "string" && id ? id : randomUUID();
}

function isWait(value: unknown): value is WorkflowWaitStep["until"] {
  return typeof value === "string" && Object.hasOwn(WORKFLOW_WAITS, value);
}

function text(value: unknown, missing: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(missing);
  return value;
}
