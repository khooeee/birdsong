import { useState, type DragEvent } from "react";

/** The dragged step's id. */
export const STEP_DRAG_TYPE = "application/x-birdsong-workflow-step";

/** Lets steps be dropped on an element, in its top or bottom half. */
export function useStepDrop(onDrop: (id: string, after: boolean) => void) {
  const [side, setSide] = useState<"before" | "after" | null>(null);
  const sideOf = (event: DragEvent) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return event.clientY < bounds.top + bounds.height / 2 ? "before" : "after";
  };
  const dropProps = {
    onDragOver: (event: DragEvent) => {
      if (!event.dataTransfer.types.includes(STEP_DRAG_TYPE)) return;
      event.preventDefault();
      // The innermost list takes the step, not the group around it.
      event.stopPropagation();
      event.dataTransfer.dropEffect = "move";
      setSide(sideOf(event));
    },
    onDragLeave: () => setSide(null),
    onDrop: (event: DragEvent) => {
      const id = event.dataTransfer.getData(STEP_DRAG_TYPE);
      if (!id) return;
      event.preventDefault();
      event.stopPropagation();
      setSide(null);
      onDrop(id, sideOf(event) === "after");
    },
  };
  return { side, dropProps };
}
