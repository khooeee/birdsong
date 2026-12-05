import type { ReactNode, RefObject } from "react";
import { onEditContextMenu } from "../copy/onEditContextMenu";
import { startRightRailResize } from "./startRightRailResize";
import "./rightRail.css";

export function RightRailLayout({
  label,
  heading = <h2>{label}</h2>,
  scrollRef,
  onClose,
  children,
}: {
  label: string;
  heading?: ReactNode;
  scrollRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <aside className="right-rail" aria-label={label}>
      <div
        className="right-rail-resize"
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize right rail"
        onPointerDown={startRightRailResize}
      />
      <div className="right-rail-header">
        {heading}
        <div className="right-rail-header-actions">
          <button type="button" className="btn" aria-label="Close right rail" data-tooltip="Close" onClick={onClose}>
            ✕
          </button>
        </div>
      </div>
      <div className="right-rail-scroll" ref={scrollRef} onContextMenu={onEditContextMenu}>
        {children}
      </div>
    </aside>
  );
}
