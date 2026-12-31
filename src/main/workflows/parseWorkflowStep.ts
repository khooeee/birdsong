import { randomUUID } from "node:crypto";
import { isAgentKind } from "../../shared/agentKind";
import { isRecord } from "../../shared/isRecord";
import { readNameList } from "../../shared/readNameList";
import { canNestGroup } from "../../shared/canNestGroup";
import type { WorkflowActionStep, WorkflowGroupStep, WorkflowStep, WorkflowWaitStep } from "../../shared/workflow";
import { WORKFLOW_WAITS } from "../../shared/workflowWaits";
import { parseModelChoices } from "../sessions/parseModelChoices";

const MAX_ROUNDS = 50;

type GroupKind = WorkflowGroupStep["kind"];

/** Validate one step and any in it. `parents` are the kinds of the groups around it, outermost first. */
export function parseWorkflowStep(value: unknown, parents: readonly GroupKind[] = []): WorkflowStep {
  if (!isRecord(value)) throw new Error("expected an object");
  if (value.kind !== "if" && value.kind !== "repeat") return parseActionStep(value);
  const kind: GroupKind = value.kind;
  if (!canNestGroup(parents, kind)) throw new Error(nestingError(parents, kind));
  if (!Array.isArray(value.steps) || !value.steps.length) throw new Error("the group needs at least one step");
  const steps = value.steps.map((step) => parseWorkflowStep(step, [...parents, kind]));
  if (value.kind === "if") {
    const outcomes = matchList(value.outcomes ?? value.outcome, "choose an outcome to match");
    return { id: stepId(value), kind: "if", outcomes, steps };
  }
  const max = Number(value.max);
  if (!Number.isInteger(max) || max < 1 || max > MAX_ROUNDS) throw new Error(`max must be 1 to ${MAX_ROUNDS}`);
  const until = matchList(value.until, "choose an outcome to repeat until");
  return { id: stepId(value), kind: "repeat", until, max, steps };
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
  if (!value.agent && [value.modelValue, value.effortValue, value.speedValue].some((choice) => choice !== undefined)) {
    throw new Error("model, effort and speed require a new agent session");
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

function nestingError(parents: readonly GroupKind[], kind: GroupKind): string {
  const name = kind === "if" ? "an If" : "a Repeat";
  return parents.at(-1) === kind ? `${name} can't go inside ${name}` : "a group inside a group holds only prompts and snoozes";
}

/** Steps written by hand need no id. */
function stepId({ id }: Record<string, unknown>): string {
  return typeof id === "string" && id ? id : randomUUID();
}

function isWait(value: unknown): value is WorkflowWaitStep["until"] {
  return typeof value === "string" && Object.hasOwn(WORKFLOW_WAITS, value);
}

/** The outcomes a group matches, any of which will do. Workflows saved before groups matched several hold one string. */
function matchList(value: unknown, missing: string): string[] {
  const list = typeof value === "string" ? [value] : readNameList(value) ?? [];
  const outcomes = [...new Set(list.filter((outcome) => outcome.trim()))];
  if (!outcomes.length) throw new Error(missing);
  return outcomes;
}

function text(value: unknown, missing: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(missing);
  return value;
}
