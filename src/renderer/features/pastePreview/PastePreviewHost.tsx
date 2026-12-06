import { useSyncExternalStore } from "react";
import { PastePreviewDialog } from "./PastePreviewDialog";
import { pastePreview } from "./pastePreviewStore";

/** Shows the paste preview dialog while a pasted image awaits confirmation. */
export function PastePreviewHost() {
  const request = useSyncExternalStore(pastePreview.subscribe, pastePreview.getSnapshot);
  return request ? <PastePreviewDialog key={request.id} request={request} /> : null;
}
