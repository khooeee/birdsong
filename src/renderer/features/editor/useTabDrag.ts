import { useState, type DragEvent } from "react";
import { explorerStore } from "../explorer/explorerStore";

const DRAG_TYPE = "application/x-birdsong-file-tab";

const isTabDrag = (event: DragEvent) => event.dataTransfer.types.includes(DRAG_TYPE);

/** The tab a drop at the pointer lands in front of; null past the middle of the last tab. */
function tabAfterPointer(event: DragEvent): string | null {
  const tabs = [...event.currentTarget.querySelectorAll<HTMLElement>(".editor-tab")];
  const next = tabs.find((tab) => {
    const { left, width } = tab.getBoundingClientRect();
    return event.clientX < left + width / 2;
  });
  return next?.dataset.path ?? null;
}

/**
 * Reorders a session's file tabs by dragging. `dragProps` go on the tab strip, so its empty space takes a drop too.
 * `dropBefore` is the tab the dragged one would land in front of: null for the end, undefined with no drag over it.
 */
export function useTabDrag(sessionId: string) {
  const [dropBefore, setDropBefore] = useState<string | null>();
  const clear = () => setDropBefore(undefined);

  const dragProps = {
    onDragStart: (event: DragEvent) => {
      const path = (event.target as HTMLElement).dataset.path;
      if (!path) return;
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData(DRAG_TYPE, path);
    },
    onDragOver: (event: DragEvent) => {
      if (!isTabDrag(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      setDropBefore(tabAfterPointer(event));
    },
    onDragLeave: (event: DragEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) clear();
    },
    onDragEnd: clear,
    onDrop: (event: DragEvent) => {
      if (!isTabDrag(event)) return;
      event.preventDefault();
      clear();
      explorerStore.moveFile(sessionId, event.dataTransfer.getData(DRAG_TYPE), tabAfterPointer(event));
    },
  };
  return { dropBefore, dragProps };
}
