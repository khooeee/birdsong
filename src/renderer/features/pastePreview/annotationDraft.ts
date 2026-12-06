import type { AnnotationShape, Point } from "./annotationShape";
import type { AnnotationTool } from "./annotationTools";

/** Sizes in display pixels; marks store them in image pixels, so they look the same at any fit scale. */
const PEN_WIDTH = 4;
const BOX_WIDTH = 3;
const TEXT_SIZE = 22;
const MIN_DRAG = 4;

/** Building one mark from a pointer drag. `scale` is display pixels per image pixel. */
export const annotationDraft = {
  start(tool: Exclude<AnnotationTool, "text">, at: Point, color: string, scale: number): AnnotationShape {
    switch (tool) {
      case "pen": return { kind: "pen", color, width: PEN_WIDTH / scale, points: [at] };
      case "arrow": return { kind: "arrow", color, width: PEN_WIDTH / scale, from: at, to: at };
      case "rect": return { kind: "rect", color, width: BOX_WIDTH / scale, from: at, to: at };
      case "redact": return { kind: "redact", from: at, to: at };
    }
  },

  extend(shape: AnnotationShape, to: Point, scale: number): AnnotationShape {
    if (shape.kind === "text") return shape;
    if (shape.kind !== "pen") return { ...shape, to };
    const last = shape.points[shape.points.length - 1];
    if (Math.hypot(to.x - last.x, to.y - last.y) * scale < 1) return shape;
    return { ...shape, points: [...shape.points, to] };
  },

  /** Drops accidental clicks for the drag tools; a pen click leaves a dot. */
  keeps(shape: AnnotationShape, scale: number): boolean {
    if (shape.kind === "pen" || shape.kind === "text") return true;
    return Math.hypot(shape.to.x - shape.from.x, shape.to.y - shape.from.y) * scale >= MIN_DRAG;
  },

  text(text: string, at: Point, color: string, scale: number): AnnotationShape {
    return { kind: "text", color, size: Math.round(TEXT_SIZE / scale), at, text };
  },

  /** The on-screen font size of a text mark while typing. */
  textDisplaySize: TEXT_SIZE,
};
