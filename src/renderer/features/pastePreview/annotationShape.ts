/** A point in the image's own pixels, so marks keep their place at any zoom and export at full size. */
export interface Point {
  x: number;
  y: number;
}

/** One mark drawn on a pasted image. `width` and `size` are in image pixels. */
export type AnnotationShape =
  | { kind: "pen"; color: string; width: number; points: Point[] }
  | { kind: "arrow"; color: string; width: number; from: Point; to: Point }
  | { kind: "rect"; color: string; width: number; from: Point; to: Point }
  | { kind: "redact"; from: Point; to: Point }
  | { kind: "text"; color: string; size: number; at: Point; text: string };
