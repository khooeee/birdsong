import { drawAnnotations } from "./drawAnnotations";
import type { PasteItem } from "./pasteItem";

/** The image to attach: the original bytes when unmarked, else a full-size PNG with the marks drawn in. */
export function flattenPastedImage(item: PasteItem): Promise<Blob> {
  const { bitmap, shapes } = item;
  if (!bitmap || !shapes.length) return Promise.resolve(item.blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("Could not draw the annotated image."));
  ctx.drawImage(bitmap, 0, 0);
  drawAnnotations(ctx, shapes);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not encode the annotated image."))), "image/png");
  });
}
