import { lazy, Suspense, useState } from "react";

const MarkdownPreviewModal = lazy(() =>
  import("./MarkdownPreviewModal").then((module) => ({ default: module.MarkdownPreviewModal })));

/** Inline "Preview" control that opens a GitHub-style Markdown modal. */
export function OpenMarkdownPreview({ path, text }: { path: string; text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="file-open-button"
        data-tooltip={`Preview ${path}`}
        onClick={() => setOpen(true)}
      >
        Preview
      </button>
      {open ? (
        <Suspense fallback={null}>
          <MarkdownPreviewModal path={path} text={text} onClose={() => setOpen(false)} />
        </Suspense>
      ) : null}
    </>
  );
}
