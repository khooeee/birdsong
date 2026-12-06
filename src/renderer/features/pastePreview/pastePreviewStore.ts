import { listenerSet } from "../../../shared/listenerSet";

export interface PastePreviewRequest {
  id: number;
  images: Blob[];
}

let current: PastePreviewRequest | null = null;
let resolveCurrent: ((images: Blob[] | null) => void) | null = null;
let nextId = 1;
const listeners = listenerSet();

/** The pasted images awaiting confirmation. One request at a time; a new paste cancels the old one. */
export const pastePreview = {
  subscribe: listeners.subscribe,

  getSnapshot(): PastePreviewRequest | null {
    return current;
  },

  /** Resolves with the images to attach (annotated ones flattened), or null when cancelled. */
  request(images: Blob[]): Promise<Blob[] | null> {
    resolveCurrent?.(null);
    return new Promise((resolve) => {
      current = { id: nextId++, images };
      resolveCurrent = resolve;
      listeners.notify();
    });
  },

  finish(id: number, images: Blob[] | null): void {
    if (current?.id !== id) return;
    resolveCurrent?.(images);
    current = null;
    resolveCurrent = null;
    listeners.notify();
  },
};
