import { workflowOutcomes } from "../../../shared/workflowOutcomes";
import type { WorkflowStep } from "../../../shared/workflow";
import { newStepKinds } from "./newStepKinds";
import type { StepActions } from "./StepActions";
import { useStepDrop } from "./useStepDrop";
import { WorkflowStepCard } from "./WorkflowStepCard";

/** The workflow's steps, or a group's, with buttons to add more. Steps can be dragged within and between lists. */
export function WorkflowStepList({ steps, groupId, actions }: {
  steps: readonly WorkflowStep[];
  /** The group these steps are in; null at the top level. */
  groupId: string | null;
  actions: StepActions;
}) {
  // Dropping on the buttons puts a step last, which is also the only way into an empty group.
  const { side, dropProps } = useStepDrop((id) => actions.move(id, groupId, null));
  const kinds = newStepKinds.filter(({ kind }) => groupId === null || kind === "prompt" || kind === "wait");
  return (
    <div className="workflow-steps">
      {steps.map((step, index) => (
        <WorkflowStepCard
          key={step.id}
          step={step}
          groupId={groupId}
          previousId={steps[index - 1]?.id}
          nextId={steps[index + 1]?.id}
          afterNextId={steps[index + 2]?.id}
          // Nearest first: the step just above is the likeliest to match.
          outcomesAbove={workflowOutcomes(steps.slice(0, index).reverse())}
          actions={actions}
        />
      ))}
      <div className={side ? "workflow-add drop-last" : "workflow-add"} {...dropProps}>
        {kinds.map(({ kind, label }) => (
          <button key={kind} type="button" className="btn" disabled={actions.disabled} onClick={() => actions.add(kind, groupId)}>
            + {label}
          </button>
        ))}
      </div>
    </div>
  );
}
