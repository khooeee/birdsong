import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { errorMessage } from "../../../shared/errorMessage";
import { AnnotationCanvas } from "./AnnotationCanvas";
import { ANNOTATION_COLORS } from "./annotationColors";
import type { AnnotationTool } from "./annotationTools";
import { flattenPastedImage } from "./flattenPastedImage";
import { handlePastePreviewKey } from "./handlePastePreviewKey";
import { AnnotationToolbar } from "./AnnotationToolbar";
import { PasteThumbnails } from "./PasteThumbnails";
import { pastePreview, type PastePreviewRequest } from "./pastePreviewStore";
import { useClaimUndoShortcuts } from "./useClaimUndoShortcuts";
import { usePasteItems } from "./usePasteItems";
import { visibleBox } from "./visibleBox";
import "../modals/modal.css";
import "./pastePreview.css";

/** Confirm pasted images before they go into the prompt, optionally marking them up first. */
export function PastePreviewDialog({ request }: { request: PastePreviewRequest }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const result = useRef<Blob[] | null>(null);
  const { items, add, undo, redo, remove } = usePasteItems(request.images);
  const [selectedId, setSelectedId] = useState(0);
  const [annotating, setAnnotating] = useState(false);
  const [tool, setTool] = useState<AnnotationTool>("pen");
  const [color, setColor] = useState(ANNOTATION_COLORS[0].value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useClaimUndoShortcuts();

  useEffect(() => {
    dialog.current?.showModal();
    // Focus the dialog itself, not its first button, so Enter attaches rather than pressing Annotate.
    dialog.current?.focus();
  }, []);

  const selected = items?.find((item) => item.id === selectedId) ?? items?.[0] ?? null;
  const ready = !!items && !busy;

  const attach = async () => {
    if (!items?.length || busy) return;
    setBusy(true);
    setError("");
    try {
      result.current = await Promise.all(items.map(flattenPastedImage));
      dialog.current?.close();
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  };

  const removeItem = (id: number) => {
    if (items?.length === 1) dialog.current?.close();
    else remove(id);
  };

  const step = (delta: number) => {
    if (!items || items.length < 2 || !selected) return;
    const index = items.indexOf(selected);
    setSelectedId(items[(index + delta + items.length) % items.length].id);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    // Window listeners belong to whatever is underneath, such as the New Session dialog's Escape.
    event.stopPropagation();
    if (!ready || !selected) return;
    handlePastePreviewKey(event, {
      attach: () => void attach(),
      undo: () => undo(selected.id),
      redo: () => redo(selected.id),
      pickTool: (next) => {
        if (!selected.bitmap) return;
        setAnnotating(true);
        setTool(next);
      },
      step,
    });
  };

  const count = items?.length ?? request.images.length;
  return (
    <dialog ref={dialog} className="paste-preview" tabIndex={-1} aria-label={count > 1 ? `Attach ${count} pasted images` : "Attach pasted image"}
      onClose={() => pastePreview.finish(request.id, result.current)}
      onCancel={(event) => { if (busy) event.preventDefault(); }}
      onKeyDown={onKeyDown}>
      <div className="modal paste-preview-body">
        <AnnotationToolbar
          annotating={annotating}
          canAnnotate={!!selected?.bitmap}
          tool={tool}
          color={color}
          canUndo={!!selected?.shapes.length}
          canRedo={!!selected?.undone.length}
          disabled={!ready}
          onToggle={() => setAnnotating((on) => !on)}
          onTool={setTool}
          onColor={setColor}
          onUndo={() => selected && undo(selected.id)}
          onRedo={() => selected && redo(selected.id)}
        />
        {selected?.bitmap ? (
          <AnnotationCanvas
            key={selected.id}
            bitmap={selected.bitmap}
            shapes={selected.shapes}
            annotating={annotating && ready}
            tool={tool}
            color={color}
            onAdd={(shape) => add(selected.id, shape)}
          />
        ) : (
          <div className="paste-preview-stage">
            <div className="paste-preview-empty">{items ? "No preview for this image format. It will attach as is." : "Loading…"}</div>
          </div>
        )}
        {items && items.length > 1 && selected ? (
          <PasteThumbnails items={items} selectedId={selected.id} disabled={busy} onSelect={setSelectedId} onRemove={removeItem} />
        ) : null}
        <div className="paste-preview-footer">
          <span className="paste-preview-info">
            {selected?.bitmap ? sizeLabel(visibleBox(selected.shapes, selected.bitmap.width, selected.bitmap.height)) : ""}
          </span>
          {error ? <span className="paste-preview-error" role="alert">{error}</span> : null}
          <button type="button" className="btn" data-native-enter disabled={busy} onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="button" className="btn primary" disabled={!ready} onClick={() => void attach()}>
            {busy ? "Attaching…" : count > 1 ? `Attach ${count} Images` : "Attach"}
          </button>
        </div>
      </div>
    </dialog>
  );
}

function sizeLabel(box: { width: number; height: number }): string {
  return `${box.width} × ${box.height}`;
}
