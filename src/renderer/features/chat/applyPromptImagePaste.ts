import { insertPromptPaths } from "./insertPromptPaths";
import { pasteImageFiles } from "./pasteImageFiles";
import { errorMessage } from "../../../shared/errorMessage";
import { pastePreview } from "../pastePreview/pastePreviewStore";

interface Args {
  event: ClipboardEvent;
  sessionId: string | null;
  draft: string;
  textarea: HTMLTextAreaElement;
  onDraftChange: (text: string) => void;
  onError: (message: string) => void;
}

/** Preview (and optionally annotate) pasted images, then save them and insert their paths at the cursor. */
export async function applyPromptImagePaste({
  event,
  sessionId,
  draft,
  textarea,
  onDraftChange,
  onError,
}: Args): Promise<void> {
  const data = event.clipboardData;
  const hasText = !!data?.getData("text/plain");
  const files = pasteImageFiles(data);
  if (!files.length && hasText) return;

  event.preventDefault();
  const start = Math.min(textarea.selectionStart, draft.length);
  const end = Math.min(textarea.selectionEnd, draft.length);
  try {
    const images = files.length ? files : await clipboardPng();
    if (!images.length) return;
    const confirmed = await pastePreview.request(images);
    if (!confirmed?.length) return;
    const paths: string[] = [];
    for (const image of confirmed) {
      paths.push(await window.birdsong.savePastedImage(sessionId, {
        mimeType: image.type || "image/png",
        bytes: new Uint8Array(await image.arrayBuffer()),
      }));
    }
    const next = insertPromptPaths(draft, start, end, paths);
    onDraftChange(next.value);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(next.cursor, next.cursor);
    });
  } catch (error) {
    onError(errorMessage(error));
  }
}

/** Chromium sometimes omits pasteboard images (TIFF screenshots) from the paste event; main reads them as PNG. */
async function clipboardPng(): Promise<Blob[]> {
  const bytes = await window.birdsong.readClipboardImage();
  return bytes ? [new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "image/png" })] : [];
}
