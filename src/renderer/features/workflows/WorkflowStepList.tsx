import { Fragment } from "react";
import type { WorkflowGroupStep, WorkflowStep } from "../../../shared/workflow";
import { useStepDrop } from "./useStepDrop";
import type { WorkflowDraft } from "./useWorkflowDraft";
import { WorkflowStepCard } from "./WorkflowStepCard";
import "./workflowGraph.css";

type ListProps = {
  steps: readonly WorkflowStep[];
  groupId: string | null;
  /** The kinds of the groups around the list, outermost first. */
  parents: readonly WorkflowGroupStep["kind"][];
  draft: WorkflowDraft;
};

export function WorkflowStepList({ steps, groupId, parents, draft }: ListProps) {
  return (
    <div className="workflow-steps">
      {steps.map((step, index) => (
        <Fragment key={step.id}>
          <Insertion groupId={groupId} parents={parents} beforeId={step.id} draft={draft} />
          <WorkflowStepCard step={step} nextId={steps[index + 1]?.id ?? null} groupId={groupId} parents={parents}
            draft={draft} />
        </Fragment>
      ))}
      <Insertion groupId={groupId} parents={parents} beforeId={null} draft={draft} />
    </div>
  );
}

/** The last connector doubles as a drop target for an empty group. */
function Insertion({ groupId, parents, beforeId, draft }: Omit<ListProps, "steps"> & { beforeId: string | null }) {
  const { panel, move, insert, disabled } = draft;
  const { side, dropProps } = useStepDrop((id) => move(id, groupId, beforeId), parents);
  const active = panel?.kind === "insert" && panel.groupId === groupId && panel.beforeId === beforeId;

  return (
    <button type="button" className={`workflow-insert${side ? " drop-before" : ""}`} {...dropProps}
      aria-pressed={active} disabled={disabled} onClick={() => insert(groupId, beforeId)}
      aria-label={beforeId ? "Insert step here" : groupId ? "Add step inside group" : "Add step"}>
      <span>＋{beforeId ? "" : " Add step"}</span>
    </button>
  );
}
