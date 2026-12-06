import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import { annotationDraft } from "./annotationDraft";
import type { AnnotationShape, Point } from "./annotationShape";
import type { AnnotationTool } from "./annotationTools";
import { drawAnnotations } from "./drawAnnotations";

interface Options {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  tool: AnnotationTool;
  color: string;
  scale: number;
  enabled: boolean;
  onAdd: (shape: AnnotationShape) => void;
  onTextAt: (at: Point) => void;
}

/**
 * Pointer handlers that draw the mark in progress on the overlay canvas and hand it over on release.
 * The draft lives in a ref and paints once per frame, so a long stroke never re-renders React.
 */
export function useAnnotationDraw({ canvasRef, tool, color, scale, enabled, onAdd, onTextAt }: Options) {
  const draft = useRef<AnnotationShape | null>(null);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const paint = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (draft.current) drawAnnotations(ctx, [draft.current]);
    });
  };

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!enabled || event.button !== 0) return;
    // Keep focus where it is: a mouse-down on the canvas would otherwise blur a text mark being typed.
    event.preventDefault();
    const at = pointOf(event);
    if (tool === "text") {
      onTextAt(at);
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    draft.current = annotationDraft.start(tool, at, color, scale);
    paint();
  };

  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!draft.current) return;
    draft.current = annotationDraft.extend(draft.current, pointOf(event), scale);
    paint();
  };

  const onPointerUp = () => {
    const shape = draft.current;
    draft.current = null;
    paint();
    if (shape && annotationDraft.keeps(shape, scale)) onAdd(shape);
  };

  const onPointerCancel = () => {
    draft.current = null;
    paint();
  };

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel };
}

/** The pointer position in image pixels, clamped to the image. */
function pointOf(event: PointerEvent<HTMLCanvasElement>): Point {
  const canvas = event.currentTarget;
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) * canvas.width) / rect.width;
  const y = ((event.clientY - rect.top) * canvas.height) / rect.height;
  return { x: Math.max(0, Math.min(canvas.width, x)), y: Math.max(0, Math.min(canvas.height, y)) };
}
