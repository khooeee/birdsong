import { useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Modal } from "../modals/Modal";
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
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  return createPortal(
    <Modal
      ref={dialogRef}
      initialFocusRef={closeRef}
      className={`modal markdown-dialog ${className}`}
      aria-label={label}
      onClose={onClose}
    >
      <div className="markdown-dialog-header">
        {heading}
        <button ref={closeRef} type="button" className="btn" aria-label={closeLabel} data-tooltip="Close"
          onClick={() => dialogRef.current?.close()}>
          ✕
        </button>
      </div>
      {children}
    </Modal>,
    document.body,
  );
}
