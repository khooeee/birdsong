import type { PointerEvent as ReactPointerEvent } from "react";
import { startColumnDrag } from "../layout/startColumnDrag";
import { railWidth } from "./railWidth";

/** Drag the left rail's right edge to resize it; persists the width on release. */
export function startRailResize(event: ReactPointerEvent): void {
  const startWidth = railWidth.read();
  startColumnDrag(event, (dx, done) => railWidth.apply(startWidth + dx, done));
}
