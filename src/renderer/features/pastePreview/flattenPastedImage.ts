import { drawAnnotations } from "./drawAnnotations";
import type { PasteItem } from "./pasteItem";
import { visibleBox } from "./visibleBox";

/** The image to attach: the original bytes when unedited, else a PNG of the cropped region at full resolution with the marks drawn in. */
export function flattenPastedImage(item: PasteItem): Promise<Blob> {
  const { bitmap, shapes } = item;
  if (!bitmap || !shapes.length) return Promise.resolve(item.blob);
  const view = visibleBox(shapes, bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = view.width;
  canvas.height = view.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("Could not draw the annotated image."));
  ctx.translate(-view.x, -view.y);
  ctx.drawImage(bitmap, 0, 0);
  drawAnnotations(ctx, shapes);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not encode the annotated image."))), "image/png");
  });
}
