import type { Point } from "./annotationShape";

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The rectangle spanned by two corners, in either order. */
export function boxOf(a: Point, b: Point): Box {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) };
}
