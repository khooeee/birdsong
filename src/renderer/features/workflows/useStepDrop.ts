import { useRef, useState, type DragEvent } from "react";
import { stepDrag } from "./stepDrag";

type Drop = { after: boolean; isGroup: boolean };

/**
 * Lets steps be dropped on an element, in its top or bottom half.
 * Targets inside a group pass `takesGroups: false`, so a dragged group shows no drop line there.
 */
export function useStepDrop(onDrop: (id: string, drop: Drop) => void, takesGroups: boolean) {
  const [side, setSide] = useState<"before" | "after" | null>(null);
  const [isGroup, setIsGroup] = useState(false);
  // Entering a child fires before leaving the parent, so count to know when the pointer really left.
  const depth = useRef(0);
  const accepts = (event: DragEvent) => {
    const kind = stepDrag.kind(event);
    return kind === "action" || (kind === "group" && takesGroups);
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
      setIsGroup(stepDrag.kind(event) === "group");
    },
    onDragLeave: (event: DragEvent) => {
      if (!accepts(event) || depth.current === 0) return;
      depth.current -= 1;
      if (depth.current === 0) setSide(null);
    },
    onDrop: (event: DragEvent) => {
      const id = stepDrag.id(event);
      if (!id || !accepts(event)) return;
      event.preventDefault();
      event.stopPropagation();
      depth.current = 0;
      setSide(null);
      onDrop(id, { after: sideOf(event) === "after", isGroup: stepDrag.kind(event) === "group" });
    },
  };
  return { side, isGroup, dropProps };
}
