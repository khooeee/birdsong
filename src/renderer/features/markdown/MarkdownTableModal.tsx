import type { ReactNode } from "react";
import { MarkdownDialog } from "./MarkdownDialog";
import "./markdownTableModal.css";

interface Props {
  children: ReactNode;
  onClose: () => void;
}

/** The whole of a clipped Markdown table, scrollable both ways. */
export function MarkdownTableModal({ children, onClose }: Props) {
  return (
    <MarkdownDialog
      className="markdown-table-modal"
      label="Table"
      closeLabel="Close table"
      onClose={onClose}
    >
      <div className="markdown-table-modal-scroll markdown-body">
        <div className="markdown-table">
          <table>{children}</table>
        </div>
      </div>
    </MarkdownDialog>
  );
}
