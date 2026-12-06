import { annotationFont } from "./annotationFont";
import type { AnnotationShape, Point } from "./annotationShape";

/** Paint marks onto a context whose units are image pixels. */
export function drawAnnotations(ctx: CanvasRenderingContext2D, shapes: readonly AnnotationShape[]): void {
  for (const shape of shapes) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    drawShape(ctx, shape);
    ctx.restore();
  }
}

function drawShape(ctx: CanvasRenderingContext2D, shape: AnnotationShape): void {
  switch (shape.kind) {
    case "pen":
      ctx.strokeStyle = shape.color;
      ctx.lineWidth = shape.width;
      strokePath(ctx, shape.points);
      return;
    case "rect": {
      const box = boxOf(shape.from, shape.to);
      ctx.strokeStyle = shape.color;
      ctx.lineWidth = shape.width;
      ctx.strokeRect(box.x, box.y, box.width, box.height);
      return;
    }
    case "redact": {
      const box = boxOf(shape.from, shape.to);
      ctx.fillStyle = "#000000";
      ctx.fillRect(box.x, box.y, box.width, box.height);
      return;
    }
    case "arrow":
      drawArrow(ctx, shape.from, shape.to, shape.color, shape.width);
      return;
    case "text":
      ctx.font = annotationFont(shape.size);
      ctx.textBaseline = "top";
      ctx.lineWidth = Math.max(2, shape.size * 0.16);
      ctx.strokeStyle = isDark(shape.color) ? "rgba(255, 255, 255, 0.85)" : "rgba(0, 0, 0, 0.7)";
      ctx.strokeText(shape.text, shape.at.x, shape.at.y);
      ctx.fillStyle = shape.color;
      ctx.fillText(shape.text, shape.at.x, shape.at.y);
  }
}

/** A smooth stroke through the points: quadratic curves between midpoints. A single point draws a dot. */
function strokePath(ctx: CanvasRenderingContext2D, points: readonly Point[]): void {
  const [first] = points;
  if (!first) return;
  ctx.beginPath();
  ctx.moveTo(first.x, first.y);
  if (points.length === 1) ctx.lineTo(first.x + 0.01, first.y);
  for (let i = 1; i < points.length - 1; i++) {
    const next = points[i + 1];
    ctx.quadraticCurveTo(points[i].x, points[i].y, (points[i].x + next.x) / 2, (points[i].y + next.y) / 2);
  }
  const last = points[points.length - 1];
  if (points.length > 1) ctx.lineTo(last.x, last.y);
  ctx.stroke();
}

function drawArrow(ctx: CanvasRenderingContext2D, from: Point, to: Point, color: string, width: number): void {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const head = Math.min(width * 4.5, Math.hypot(to.x - from.x, to.y - from.y));
  // Stop the shaft inside the head so its round cap does not poke past the tip.
  const shaftEnd = { x: to.x - Math.cos(angle) * head * 0.6, y: to.y - Math.sin(angle) * head * 0.6 };
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(shaftEnd.x, shaftEnd.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(to.x - head * Math.cos(angle - 0.45), to.y - head * Math.sin(angle - 0.45));
  ctx.lineTo(to.x - head * Math.cos(angle + 0.45), to.y - head * Math.sin(angle + 0.45));
  ctx.closePath();
  ctx.fill();
}

function boxOf(a: Point, b: Point): { x: number; y: number; width: number; height: number } {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) };
}

/** True for dark hex colors, which need a light outline to stay readable. */
function isDark(hex: string): boolean {
  const value = Number.parseInt(hex.slice(1), 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b < 96;
}
