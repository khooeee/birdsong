import type { AnnotationShape } from "./annotationShape";

/** One pasted image in the preview, with its marks and the ones undone (for redo). */
export interface PasteItem {
  id: number;
  blob: Blob;
  /** Decoded pixels, or null when Chromium cannot decode the format; such images attach as-is. */
  bitmap: ImageBitmap | null;
  url: string;
  shapes: AnnotationShape[];
  undone: AnnotationShape[];
}
