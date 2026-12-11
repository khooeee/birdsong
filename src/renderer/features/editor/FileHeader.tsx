import { useState } from "react";
import { isMarkdownFile } from "../files/isMarkdownFile";
import { MarkdownPreviewModal } from "../files/MarkdownPreviewModal";
import { displayPath } from "./displayPath";
import { fileBufferStore } from "./fileBufferStore";
import { isJsonFile } from "./isJsonFile";
import { JsonFormatButtons } from "./JsonFormatButtons";

/** Path of the active file, with Preview (Markdown, as currently edited) or Prettify and Stringify (JSON). */
export function FileHeader({ sessionId, path }: { sessionId: string; path: string }) {
  const [preview, setPreview] = useState<string | null>(null);

  const showPreview = () => {
    const buffer = fileBufferStore.get(sessionId, path);
    if (buffer?.kind === "text") setPreview(buffer.live.state.doc.toString());
  };

  return (
    <div className="file-header">
      <span className="file-header-path" title={displayPath(path)}>{displayPath(path)}</span>
      {isMarkdownFile(path) ? (
        <button type="button" className="file-open-button" onClick={showPreview}>Preview</button>
      ) : null}
      {isJsonFile(path) ? (
        <JsonFormatButtons key={`${sessionId}:${path}`} sessionId={sessionId} path={path} />
      ) : null}
      {preview !== null ? (
        <MarkdownPreviewModal path={path} text={preview} onClose={() => setPreview(null)} />
      ) : null}
    </div>
  );
}
