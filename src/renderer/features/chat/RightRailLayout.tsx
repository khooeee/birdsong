import type { ReactNode, RefObject } from "react";
import type { SaveMarkdownView } from "../../../shared/saveMarkdownView";
import { onEditContextMenu } from "../copy/onEditContextMenu";
import { startRightRailResize } from "./startRightRailResize";
import "./rightRail.css";

export function RightRailLayout({
  label,
  heading = <h2>{label}</h2>,
  actions,
  saveView,
  scrollRef,
  onClose,
  children,
}: {
  label: string;
  heading?: ReactNode;
  actions?: ReactNode;
  saveView?: SaveMarkdownView;
  scrollRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <aside className="right-rail" aria-label={label} data-save-view={saveView}>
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
          {actions}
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
