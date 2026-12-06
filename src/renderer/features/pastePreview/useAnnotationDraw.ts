import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import { annotationDraft } from "./annotationDraft";
import type { AnnotationShape, Point } from "./annotationShape";
import type { AnnotationTool } from "./annotationTools";
import type { Box } from "./boxOf";
import { drawAnnotations } from "./drawAnnotations";
import { drawCropDraft } from "./drawCropDraft";

interface Options {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  tool: AnnotationTool;
  color: string;
  scale: number;
  /** The visible part of the image; marks and crops stay inside it. */
  bounds: Box;
  enabled: boolean;
  onAdd: (shape: AnnotationShape) => void;
  onTextAt: (at: Point) => void;
}

/**
 * Pointer handlers that draw the mark in progress on the overlay canvas and hand it over on release.
 * The draft lives in a ref and paints once per frame, so a long stroke never re-renders React.
 */
export function useAnnotationDraw({ canvasRef, tool, color, scale, bounds, enabled, onAdd, onTextAt }: Options) {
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
      const shape = draft.current;
      if (shape?.kind === "crop") drawCropDraft(ctx, shape, 1.5 / scale);
      else if (shape) drawAnnotations(ctx, [shape]);
    });
  };

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!enabled || event.button !== 0) return;
    // Keep focus where it is: a mouse-down on the canvas would otherwise blur a text mark being typed.
    event.preventDefault();
    const at = pointOf(event, bounds);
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
    draft.current = annotationDraft.extend(draft.current, pointOf(event, bounds), scale);
    paint();
  };

  const onPointerUp = () => {
    const shape = draft.current;
    draft.current = null;
    paint();
    if (shape && annotationDraft.keeps(shape, scale)) onAdd(annotationDraft.finish(shape));
  };

  const onPointerCancel = () => {
    draft.current = null;
    paint();
  };

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel };
}

/** The pointer position in image pixels, clamped to the visible part. */
function pointOf(event: PointerEvent<HTMLCanvasElement>, bounds: Box): Point {
  const canvas = event.currentTarget;
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) * canvas.width) / rect.width;
  const y = ((event.clientY - rect.top) * canvas.height) / rect.height;
  return {
    x: Math.max(bounds.x, Math.min(bounds.x + bounds.width, x)),
    y: Math.max(bounds.y, Math.min(bounds.y + bounds.height, y)),
  };
}
