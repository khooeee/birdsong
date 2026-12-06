import { ANNOTATION_COLORS } from "./annotationColors";
import { ANNOTATION_TOOLS, type AnnotationTool } from "./annotationTools";
import { isMac } from "../shortcuts/isMac";

const UNDO_HINT = isMac ? "⌘Z" : "Ctrl+Z";
const REDO_HINT = isMac ? "⇧⌘Z" : "Ctrl+Shift+Z";

/** The Annotate switch and, while it is on, the tools, colors, and undo/redo. */
export function AnnotationToolbar({
  annotating,
  canAnnotate,
  tool,
  color,
  canUndo,
  canRedo,
  disabled,
  onToggle,
  onTool,
  onColor,
  onUndo,
  onRedo,
}: {
  annotating: boolean;
  canAnnotate: boolean;
  tool: AnnotationTool;
  color: string;
  canUndo: boolean;
  canRedo: boolean;
  disabled: boolean;
  onToggle: () => void;
  onTool: (tool: AnnotationTool) => void;
  onColor: (color: string) => void;
  onUndo: () => void;
  onRedo: () => void;
}) {
  return (
    <div className="paste-preview-toolbar" role="toolbar" aria-label="Annotate">
      <button type="button" className="btn" aria-pressed={annotating} disabled={disabled || !canAnnotate}
        title={canAnnotate ? "Draw on the image before attaching" : "This image format can't be annotated"}
        onClick={onToggle}>
        Annotate
      </button>
      {annotating ? (
        <>
          <div className="paste-preview-group">
            {ANNOTATION_TOOLS.map((entry) => (
              <button key={entry.id} type="button" className="btn" aria-pressed={tool === entry.id} disabled={disabled}
                title={`${entry.label} (${entry.key.toUpperCase()})`} onClick={() => onTool(entry.id)}>
                {entry.label}
              </button>
            ))}
          </div>
          <div className="paste-preview-group" role="radiogroup" aria-label="Color">
            {ANNOTATION_COLORS.map((entry) => (
              <button key={entry.value} type="button" role="radio" className="paste-preview-swatch"
                aria-checked={color === entry.value} aria-label={entry.label} title={entry.label}
                disabled={disabled || tool === "redact" || tool === "crop"} style={{ background: entry.value }}
                onClick={() => onColor(entry.value)} />
            ))}
          </div>
          <div className="paste-preview-group">
            <button type="button" className="btn" disabled={disabled || !canUndo} title={`Undo (${UNDO_HINT})`} onClick={onUndo}>Undo</button>
            <button type="button" className="btn" disabled={disabled || !canRedo} title={`Redo (${REDO_HINT})`} onClick={onRedo}>Redo</button>
          </div>
        </>
      ) : null}
    </div>
  );
}
