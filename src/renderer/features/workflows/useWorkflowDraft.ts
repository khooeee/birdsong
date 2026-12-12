import { useCallback, useState } from "react";
import type { WorkflowActionStep, WorkflowStep } from "../../../shared/workflow";
import { newStep } from "./newStep";
import { addStep, editStep, moveStep } from "./stepEdits";
import { workflowStepErrors } from "./workflowStepErrors";

type Panel =
  | { kind: "edit"; id: string }
  | { kind: "insert"; groupId: string | null; beforeId: string | null };

export type WorkflowDraft = ReturnType<typeof useWorkflowDraft>;

function locate(steps: WorkflowStep[], id: string) {
  for (const [index, step] of steps.entries()) {
    if (step.id === id) return { step, index, groupId: null };
    if (!("steps" in step)) continue;
    const inner = step.steps.findIndex((child) => child.id === id);
    if (inner >= 0) return { step: step.steps[inner], index: inner, groupId: step.id };
  }
}

/** The inspector points into the draft by id so moving a step never loses its edits. */
export function useWorkflowDraft(initial: WorkflowStep[], disabled: boolean) {
  const [steps, setSteps] = useState(initial);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [collapsed, setCollapsed] = useState(() => initial.filter((step) => "steps" in step).map((step) => step.id));
  const [submitted, setSubmitted] = useState(false);
  const errors = workflowStepErrors(steps, submitted);
  const selection = panel?.kind === "edit" ? locate(steps, panel.id) : undefined;

  // Stable, so a drag resting on a closed group keeps its timer across renders.
  const expand = useCallback((id: string) => {
    setCollapsed((current) => current.filter((groupId) => groupId !== id));
  }, []);

  function select(id: string) {
    expand(locate(steps, id)?.groupId ?? id);
    setPanel({ kind: "edit", id });
  }

  function insert(groupId: string | null, beforeId: string | null) {
    if (groupId) expand(groupId);
    setPanel({ kind: "insert", groupId, beforeId });
  }

  function toggle(groupId: string) {
    if (collapsed.includes(groupId)) return expand(groupId);
    const activeGroup = panel?.kind === "insert" ? panel.groupId : selection?.groupId;
    if (activeGroup === groupId) setPanel(null);
    setCollapsed([...collapsed, groupId]);
  }

  function add(kind: WorkflowStep["kind"]) {
    if (panel?.kind !== "insert") return;
    const step = newStep(kind);
    setSteps((current) => addStep(current, step, panel.groupId, panel.beforeId));
    select(step.id);
  }

  function move(id: string, groupId: string | null, beforeId: string | null) {
    if (disabled) return;
    setSteps((current) => moveStep(current, id, groupId, beforeId));
    if (groupId) expand(groupId);
    if (panel?.kind === "insert") setPanel(null);
  }

  function remove(id: string) {
    setSteps((current) => editStep(current, id, () => null));
    setPanel(null);
  }

  function wrap(start: number, children: WorkflowActionStep[]) {
    const repeat = newStep("repeat", children);
    setSteps((current) => current.toSpliced(start, children.length, repeat));
    select(repeat.id);
  }

  function ungroup(index: number) {
    const group = steps[index];
    if (!group || !("steps" in group)) return;
    setSteps(steps.toSpliced(index, 1, ...group.steps));
    setPanel(null);
  }

  function validate() {
    setSubmitted(true);
    const [first] = workflowStepErrors(steps, true).keys();
    if (!first) return true;
    select(first);
    return false;
  }

  return {
    steps, panel, selection, disabled, collapsed, errors,
    select, insert, expand, toggle, add, move, remove, wrap, ungroup, validate,
    close: () => setPanel(null),
    change: (step: WorkflowStep) => setSteps((current) => editStep(current, step.id, () => step)),
  };
}
