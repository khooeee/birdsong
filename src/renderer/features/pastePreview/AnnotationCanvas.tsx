import { useEffect, useRef, useState } from "react";
import { annotationDraft } from "./annotationDraft";
import type { AnnotationShape, Point } from "./annotationShape";
import type { AnnotationTool } from "./annotationTools";
import { drawAnnotations } from "./drawAnnotations";
import { TextAnnotationInput } from "./TextAnnotationInput";
import { useAnnotationDraw } from "./useAnnotationDraw";
import { useFitScale } from "./useFitScale";

/**
 * A pasted image fitted to the stage, with its marks. Two stacked canvases at the image's own size:
 * the lower one holds the image and finished marks, the upper one the mark being drawn.
 */
export function AnnotationCanvas({
  bitmap,
  shapes,
  annotating,
  tool,
  color,
  onAdd,
}: {
  bitmap: ImageBitmap;
  shapes: AnnotationShape[];
  annotating: boolean;
  tool: AnnotationTool;
  color: string;
  onAdd: (shape: AnnotationShape) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLCanvasElement>(null);
  const draftRef = useRef<HTMLCanvasElement>(null);
  const scale = useFitScale(stageRef, bitmap.width, bitmap.height);
  const [textAt, setTextAt] = useState<Point | null>(null);
  const textAtRef = useRef<Point | null>(null);

  useEffect(() => {
    const ctx = baseRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, bitmap.width, bitmap.height);
    ctx.drawImage(bitmap, 0, 0);
    drawAnnotations(ctx, shapes);
  }, [bitmap, shapes]);

  const openText = (at: Point | null) => {
    textAtRef.current = at;
    setTextAt(at);
  };

  // Reads the ref, not state, so a blur that follows Enter cannot add the same text twice.
  const commitText = (text: string) => {
    const at = textAtRef.current;
    if (!at) return;
    openText(null);
    if (text.trim()) onAdd(annotationDraft.text(text, at, color, scale));
  };

  const draw = useAnnotationDraw({
    canvasRef: draftRef,
    tool,
    color,
    scale,
    enabled: annotating,
    onAdd,
    onTextAt: (at) => {
      // Clicking away from a text mark keeps it (focus leaving the field commits); the next click starts another.
      if (textAtRef.current) stageRef.current?.closest("dialog")?.focus();
      else openText(at);
    },
  });

  return (
    <div ref={stageRef} className="paste-preview-stage">
      <div className="paste-preview-frame" style={{ width: bitmap.width * scale, height: bitmap.height * scale }}>
        <canvas ref={baseRef} width={bitmap.width} height={bitmap.height} />
        <canvas
          ref={draftRef}
          width={bitmap.width}
          height={bitmap.height}
          className={annotating ? `paste-preview-draw tool-${tool}` : undefined}
          onPointerDown={draw.onPointerDown}
          onPointerMove={draw.onPointerMove}
          onPointerUp={draw.onPointerUp}
          onPointerCancel={draw.onPointerCancel}
        />
        {textAt ? (
          <TextAnnotationInput
            left={textAt.x * scale}
            top={textAt.y * scale}
            fontSize={annotationDraft.textDisplaySize}
            color={color}
            onCommit={commitText}
            onCancel={() => openText(null)}
          />
        ) : null}
      </div>
    </div>
  );
}
