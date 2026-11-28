import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useModalKeyboard } from "../modals/useModalKeyboard";
import "../modals/modal.css";
import "./markdownTableModal.css";

interface Props {
  rows: number;
  children: ReactNode;
  onClose: () => void;
}

/** The whole of a clipped Markdown table, scrollable both ways. */
export function MarkdownTableModal({ rows, children, onClose }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useModalKeyboard(dialogRef, onClose);

  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div
        ref={dialogRef}
        className="modal markdown-table-modal"
        role="dialog"
        aria-label="Table"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="markdown-table-modal-header">
          <h2>{rows} rows</h2>
          <button ref={closeRef} type="button" className="btn" aria-label="Close table" data-tooltip="Close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="markdown-table-modal-scroll markdown-body">
          <div className="markdown-table">
            <table>{children}</table>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
