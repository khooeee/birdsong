import type { WorkflowStep } from "../../../shared/workflow";
import { LineIcon } from "../icons/LineIcon";

const paths = {
  prompt: "M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2ZM8 9h8m-8 4h5",
  wait: "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18Zm0 4v5l4 2",
  if: "M12 2 22 12 12 22 2 12ZM10 10a2 2 0 1 1 3 1.7c-.8.5-1 1-1 1.5m0 2.8v.1",
  repeat: "m14 2 4 4-4 4M18 6H8a5 5 0 0 0-5 5v1m7 10-4-4 4-4m-4 4h10a5 5 0 0 0 5-5v-1",
};

export function WorkflowStepIcon({ kind }: { kind: WorkflowStep["kind"] }) {
  return <LineIcon size={17} className="workflow-kind"><path d={paths[kind]} /></LineIcon>;
}
