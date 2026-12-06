import type { AnnotationShape } from "./annotationShape";
import { boxOf, type Box } from "./boxOf";

/** The part of the image that is shown and attached: the latest crop in the history, else all of it. */
export function visibleBox(shapes: readonly AnnotationShape[], width: number, height: number): Box {
  for (let i = shapes.length - 1; i >= 0; i--) {
    const shape = shapes[i];
    if (shape.kind === "crop") return boxOf(shape.from, shape.to);
  }
  return { x: 0, y: 0, width, height };
}
