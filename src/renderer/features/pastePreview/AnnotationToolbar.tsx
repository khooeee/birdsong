import { ANNOTATION_COLORS } from "./annotationColors";
import { ANNOTATION_TOOLS, type AnnotationTool } from "./annotationTools";
import { isMac } from "../shortcuts/isMac";

const UNDO_HINT = isMac ? "⌘Z" : "Ctrl+Z";
const REDO_HINT = isMac ? "⇧⌘Z" : "Ctrl+Shift+Z";

/** The tools, colors, and undo/redo. Disabled for images that can't be decoded, which attach as-is. */
export function AnnotationToolbar({
  canAnnotate,
  tool,
  color,
  canUndo,
  canRedo,
  disabled,
  onTool,
  onColor,
  onUndo,
  onRedo,
}: {
  canAnnotate: boolean;
  tool: AnnotationTool;
  color: string;
  canUndo: boolean;
  canRedo: boolean;
  disabled: boolean;
  onTool: (tool: AnnotationTool) => void;
  onColor: (color: string) => void;
  onUndo: () => void;
  onRedo: () => void;
}) {
  const off = disabled || !canAnnotate;
  return (
    <div className="paste-preview-toolbar" role="toolbar" aria-label="Annotate">
      <div className="paste-preview-group">
        {ANNOTATION_TOOLS.map((entry) => (
          <button key={entry.id} type="button" className="btn" aria-pressed={tool === entry.id} disabled={off}
            title={`${entry.label} (${entry.key.toUpperCase()})`} onClick={() => onTool(entry.id)}>
            {entry.label}
          </button>
        ))}
      </div>
      <div className="paste-preview-group" role="radiogroup" aria-label="Color">
        {ANNOTATION_COLORS.map((entry) => (
          <button key={entry.value} type="button" role="radio" className="paste-preview-swatch"
            aria-checked={color === entry.value} aria-label={entry.label} title={entry.label}
            disabled={off || tool === "redact" || tool === "crop"} style={{ background: entry.value }}
            onClick={() => onColor(entry.value)} />
        ))}
      </div>
      <div className="paste-preview-group">
        <button type="button" className="btn" disabled={off || !canUndo} title={`Undo (${UNDO_HINT})`} onClick={onUndo}>Undo</button>
        <button type="button" className="btn" disabled={off || !canRedo} title={`Redo (${REDO_HINT})`} onClick={onRedo}>Redo</button>
      </div>
    </div>
  );
}
