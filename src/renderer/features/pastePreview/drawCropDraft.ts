import type { AnnotationShape } from "./annotationShape";
import { boxOf } from "./boxOf";

/** While dragging a crop: dim what will be cut away and outline what stays. */
export function drawCropDraft(ctx: CanvasRenderingContext2D, crop: Extract<AnnotationShape, { kind: "crop" }>, lineWidth: number): void {
  const box = boxOf(crop.from, crop.to);
  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.clearRect(box.x, box.y, box.width, box.height);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = lineWidth;
  ctx.setLineDash([lineWidth * 4, lineWidth * 3]);
  ctx.strokeRect(box.x, box.y, box.width, box.height);
  ctx.restore();
}
