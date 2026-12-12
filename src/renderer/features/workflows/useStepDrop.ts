import { useRef, useState, type DragEvent } from "react";
import type { WorkflowGroupStep } from "../../../shared/workflow";
import { stepDrag } from "./stepDrag";
import { stepFits, type StepShape } from "./stepFits";

type Drop = { after: boolean; shape: StepShape };

/**
 * Lets steps be dropped on an element, in its top or bottom half. `parents` are the kinds of the groups around the
 * element's list, so a step that can't go there shows no drop line.
 */
export function useStepDrop(onDrop: (id: string, drop: Drop) => void, parents: readonly WorkflowGroupStep["kind"][]) {
  const [side, setSide] = useState<"before" | "after" | null>(null);
  const [shape, setShape] = useState<StepShape | null>(null);
  // Entering a child fires before leaving the parent, so count to know when the pointer really left.
  const depth = useRef(0);
  const accepts = (event: DragEvent) => {
    const dragged = stepDrag.shape(event);
    return !!dragged && stepFits(parents, dragged);
  };
  const sideOf = (event: DragEvent) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return event.clientY < bounds.top + bounds.height / 2 ? "before" : "after";
  };
  const dropProps = {
    onDragEnter: (event: DragEvent) => {
      if (!accepts(event)) return;
      event.preventDefault();
      depth.current += 1;
    },
    onDragOver: (event: DragEvent) => {
      if (!accepts(event)) return;
      event.preventDefault();
      // The innermost list takes the step, not the group around it.
      event.stopPropagation();
      event.dataTransfer.dropEffect = "move";
      setSide(sideOf(event));
      setShape(stepDrag.shape(event));
    },
    onDragLeave: (event: DragEvent) => {
      if (!accepts(event) || depth.current === 0) return;
      depth.current -= 1;
      if (depth.current === 0) setSide(null);
    },
    onDrop: (event: DragEvent) => {
      const id = stepDrag.id(event);
      const dropped = stepDrag.shape(event);
      if (!id || !dropped || !accepts(event)) return;
      event.preventDefault();
      event.stopPropagation();
      depth.current = 0;
      setSide(null);
      onDrop(id, { after: sideOf(event) === "after", shape: dropped });
    },
  };
  return { side, shape, dropProps };
}
