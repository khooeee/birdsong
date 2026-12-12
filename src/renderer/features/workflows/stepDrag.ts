import type { DragEvent } from "react";

const STEP = "application/x-birdsong-workflow-step";
// While dragging, targets can read only the data types, so a dragged group adds a second one.
const GROUP = "application/x-birdsong-workflow-group";

/** The drag data of a workflow step: its id, and whether it is a group. */
export const stepDrag = {
  start(event: DragEvent, id: string, isGroup: boolean, image: Element | null) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(STEP, id);
    if (isGroup) event.dataTransfer.setData(GROUP, id);
    if (image) event.dataTransfer.setDragImage(image, 12, 12);
  },
  kind(event: DragEvent): "action" | "group" | null {
    const { types } = event.dataTransfer;
    if (!types.includes(STEP)) return null;
    return types.includes(GROUP) ? "group" : "action";
  },
  id: (event: DragEvent) => event.dataTransfer.getData(STEP),
};
