import type { DragEvent } from "react";
import type { WorkflowStep } from "../../../shared/workflow";
import type { StepShape } from "./stepFits";

const STEP = "application/x-birdsong-workflow-step";
// While dragging, targets can read only the data types, so the step's shape is a second type.
const SHAPE = "application/x-birdsong-workflow-shape-";
const KINDS: readonly string[] = ["prompt", "wait", "if", "repeat"] satisfies WorkflowStep["kind"][];

/** The drag data of a workflow step: its id, and its shape for drop targets to check. */
export const stepDrag = {
  start(event: DragEvent, id: string, { kind, levels }: StepShape, image: Element | null) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(STEP, id);
    event.dataTransfer.setData(`${SHAPE}${kind}-${levels}`, id);
    if (image) event.dataTransfer.setDragImage(image, 12, 12);
  },
  shape(event: DragEvent): StepShape | null {
    const { types } = event.dataTransfer;
    const type = types.includes(STEP) ? types.find((other) => other.startsWith(SHAPE)) : undefined;
    const [kind, levels] = type?.slice(SHAPE.length).split("-") ?? [];
    if (!kind || !KINDS.includes(kind)) return null;
    return { kind: kind as WorkflowStep["kind"], levels: Number(levels) || 0 };
  },
  id: (event: DragEvent) => event.dataTransfer.getData(STEP),
};
