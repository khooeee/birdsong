import { useCallback, useState } from "react";
import type { WorkflowStep, WorkflowWaitStep } from "../../../shared/workflow";
import { findStep } from "./findStep";
import { newStep } from "./newStep";
import { addStep, editStep, moveStep } from "./stepEdits";
import { workflowStepErrors } from "./workflowStepErrors";

type Panel =
  | { kind: "edit"; id: string }
  | { kind: "insert"; groupId: string | null; beforeId: string | null };

export type WorkflowDraft = ReturnType<typeof useWorkflowDraft>;

function groupIds(steps: readonly WorkflowStep[]): string[] {
  return steps.flatMap((step) => ("steps" in step ? [step.id, ...groupIds(step.steps)] : []));
}

/** The inspector points into the draft by id so moving a step never loses its edits. */
export function useWorkflowDraft(initial: WorkflowStep[], disabled: boolean, waits: WorkflowWaitStep["until"][]) {
  const [steps, setSteps] = useState(initial);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [collapsed, setCollapsed] = useState(() => groupIds(initial));
  const [submitted, setSubmitted] = useState(false);
  const errors = workflowStepErrors(steps, submitted);
  const selection = panel?.kind === "edit" ? findStep(steps, panel.id) : undefined;

  // Stable, so a drag resting on a closed group keeps its timer across renders.
  const expand = useCallback((id: string) => {
    setCollapsed((current) => current.filter((groupId) => groupId !== id));
  }, []);

  function select(id: string) {
    const parents = findStep(steps, id)?.parents ?? [];
    for (const group of parents) expand(group.id);
    expand(id);
    setPanel({ kind: "edit", id });
  }

  function insert(groupId: string | null, beforeId: string | null) {
    if (groupId) expand(groupId);
    setPanel({ kind: "insert", groupId, beforeId });
  }

  function toggle(groupId: string) {
    if (collapsed.includes(groupId)) return expand(groupId);
    // Close the panel when what it points at folds out of sight.
    const group = findStep(steps, groupId)?.step;
    const inner = group && "steps" in group ? group.steps : [];
    const target = panel?.kind === "insert" ? panel.groupId : panel?.id;
    if (target && ((panel?.kind === "insert" && target === groupId) || findStep(inner, target))) setPanel(null);
    setCollapsed([...collapsed, groupId]);
  }

  function add(kind: WorkflowStep["kind"]) {
    if (panel?.kind !== "insert") return;
    const step = newStep(kind, waits.at(0));
    if (!step) return;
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
    setSteps((current) => editStep(current, id, () => []));
    setPanel(null);
  }

  /** Put a group's steps in its place. */
  function ungroup(id: string) {
    setSteps((current) => editStep(current, id, (group) => ("steps" in group ? group.steps : [group])));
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
    steps, panel, selection, collapsed, disabled, waits, errors,
    select, insert, expand, toggle, add, move, remove, ungroup, validate,
    close: () => setPanel(null),
    change: (step: WorkflowStep) => setSteps((current) => editStep(current, step.id, () => [step])),
  };
}
