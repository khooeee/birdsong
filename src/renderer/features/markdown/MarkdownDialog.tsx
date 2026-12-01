import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useModalKeyboard } from "../modals/useModalKeyboard";
import "../modals/modal.css";
import "./markdownDialog.css";

export function MarkdownDialog({
  className,
  label,
  heading = <h2>{label}</h2>,
  closeLabel,
  onClose,
  children,
}: {
  className: string;
  label: string;
  heading?: ReactNode;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}) {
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
        className={`modal markdown-dialog ${className}`}
        role="dialog"
        aria-label={label}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="markdown-dialog-header">
          {heading}
          <button ref={closeRef} type="button" className="btn" aria-label={closeLabel} data-tooltip="Close" onClick={onClose}>
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
