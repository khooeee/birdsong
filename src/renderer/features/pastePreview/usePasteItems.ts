import { useCallback, useEffect, useState } from "react";
import type { AnnotationShape } from "./annotationShape";
import type { PasteItem } from "./pasteItem";

/** Decode the pasted images and keep each one's marks, with per-image undo and redo. Null while decoding. */
export function usePasteItems(images: Blob[]) {
  const [items, setItems] = useState<PasteItem[] | null>(null);

  useEffect(() => {
    let live = true;
    let decoded: PasteItem[] = [];
    void Promise.all(images.map((blob) => createImageBitmap(blob).catch(() => null))).then((bitmaps) => {
      decoded = images.map((blob, id) => ({
        id,
        blob,
        bitmap: bitmaps[id],
        url: URL.createObjectURL(blob),
        shapes: [],
        undone: [],
      }));
      if (live) setItems(decoded);
      else release(decoded);
    });
    return () => {
      live = false;
      release(decoded);
    };
  }, [images]);

  const update = useCallback((id: number, change: (item: PasteItem) => PasteItem) => {
    setItems((list) => list?.map((item) => (item.id === id ? change(item) : item)) ?? list);
  }, []);

  const add = useCallback((id: number, shape: AnnotationShape) => {
    update(id, (item) => ({ ...item, shapes: [...item.shapes, shape], undone: [] }));
  }, [update]);

  const undo = useCallback((id: number) => {
    update(id, (item) => item.shapes.length ? {
      ...item,
      shapes: item.shapes.slice(0, -1),
      undone: [...item.undone, item.shapes[item.shapes.length - 1]],
    } : item);
  }, [update]);

  const redo = useCallback((id: number) => {
    update(id, (item) => item.undone.length ? {
      ...item,
      shapes: [...item.shapes, item.undone[item.undone.length - 1]],
      undone: item.undone.slice(0, -1),
    } : item);
  }, [update]);

  const remove = useCallback((id: number) => {
    setItems((list) => list?.filter((item) => item.id !== id) ?? list);
  }, []);

  return { items, add, undo, redo, remove };
}

function release(items: PasteItem[]): void {
  for (const item of items) {
    item.bitmap?.close();
    URL.revokeObjectURL(item.url);
  }
}
