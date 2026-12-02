import { useRef, useState, type PointerEvent, type RefObject } from "react";

/** Pointer travel (px) beyond which a press is a pan, not a click. */
const CLICK_SLOP = 4;

type Drag = {
  pointerId: number;
  x: number;
  y: number;
  scrollLeft: number;
  scrollTop: number;
  onCanvas: boolean;
  moved: boolean;
};

function onScrollbar(stage: HTMLElement, event: PointerEvent<HTMLElement>): boolean {
  const rect = stage.getBoundingClientRect();
  const barX = stage.offsetHeight - stage.clientHeight;
  const barY = stage.offsetWidth - stage.clientWidth;
  return event.clientY >= rect.bottom - barX || event.clientX >= rect.right - barY;
}

/** Drag scrolls the workspace. The scrollbars move with the pointer. A click on bare canvas calls onCanvasClick. */
export function useImagePan(stageRef: RefObject<HTMLDivElement | null>, onCanvasClick: () => void) {
  const dragRef = useRef<Drag | null>(null);
  const [dragging, setDragging] = useState(false);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const stage = stageRef.current;
    if (!stage || onScrollbar(stage, event)) return;
    dragRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      scrollLeft: stage.scrollLeft,
      scrollTop: stage.scrollTop,
      onCanvas: event.target === stage,
      moved: false,
    };
    stage.setPointerCapture(event.pointerId);
    setDragging(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const stage = stageRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !stage) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) > CLICK_SLOP) drag.moved = true;
    stage.scrollLeft = drag.scrollLeft - dx;
    stage.scrollTop = drag.scrollTop - dy;
  };

  const finish = (event: PointerEvent<HTMLDivElement>): Drag | null => {
    const drag = dragRef.current;
    if (drag?.pointerId !== event.pointerId) return null;
    dragRef.current = null;
    setDragging(false);
    return drag;
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const drag = finish(event);
    if (drag?.onCanvas && !drag.moved) onCanvasClick();
  };

  const onPointerCancel = (event: PointerEvent<HTMLDivElement>) => {
    finish(event);
  };

  return { dragging, onPointerDown, onPointerMove, onPointerUp, onPointerCancel };
}
