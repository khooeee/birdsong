import { memo } from "react";
import { baseName } from "./baseName";
import { displayPath } from "./displayPath";
import { useFileBuffer } from "./useFileBuffer";

interface Props {
  sessionId: string;
  path: string;
  active: boolean;
  /** Replaced by the next previewed file; shown in italics. */
  preview: boolean;
  /** The side of the tab where a dragged tab would land. */
  dropSide: "before" | "after" | null;
  onActivate: (path: string) => void;
  onPin: (path: string) => void;
  onClose: (path: string) => void;
}

/** One editor tab: a dot while unsaved (× on hover), double-click keeps a preview, middle-click closes, dragging moves it. */
export const EditorTab = memo(function EditorTab({
  sessionId,
  path,
  active,
  preview,
  dropSide,
  onActivate,
  onPin,
  onClose,
}: Props) {
  const buffer = useFileBuffer(sessionId, path);
  const dirty = buffer?.kind === "text" && buffer.dirty;
  const name = baseName(path);

  return (
    <div
      role="tab"
      aria-selected={active}
      className={`editor-tab${active ? " active" : ""}${dirty ? " dirty" : ""}${preview ? " preview" : ""}${dropSide ? ` drop-${dropSide}` : ""}`}
      title={displayPath(path)}
      data-path={path}
      draggable
      onClick={() => onActivate(path)}
      onDoubleClick={() => onPin(path)}
      onMouseDown={(event) => {
        if (event.button === 1) event.preventDefault();
      }}
      onAuxClick={(event) => {
        if (event.button !== 1) return;
        event.preventDefault();
        onClose(path);
      }}
    >
      <span className="editor-tab-name">{name}</span>
      <button
        type="button"
        className="editor-tab-close"
        aria-label={dirty ? `Close ${name} (unsaved)` : `Close ${name}`}
        onClick={(event) => {
          event.stopPropagation();
          onClose(path);
        }}
      >
        <span className="editor-tab-dot" aria-hidden="true" />
        <span className="editor-tab-x" aria-hidden="true">✕</span>
      </button>
    </div>
  );
});
