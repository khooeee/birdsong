/** A point in the image's own pixels, so marks keep their place at any zoom and export at full size. */
export interface Point {
  x: number;
  y: number;
}

/**
 * One edit to a pasted image, kept in its undo history. `width` and `size` are in image pixels.
 * A crop draws nothing: the latest one sets the region that is shown and attached.
 */
export type AnnotationShape =
  | { kind: "crop"; from: Point; to: Point }
  | { kind: "pen"; color: string; width: number; points: Point[] }
  | { kind: "arrow"; color: string; width: number; from: Point; to: Point }
  | { kind: "rect"; color: string; width: number; from: Point; to: Point }
  | { kind: "fill"; color: string; from: Point; to: Point }
  | { kind: "text"; color: string; size: number; at: Point; text: string };
