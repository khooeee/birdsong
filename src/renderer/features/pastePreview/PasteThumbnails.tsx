import type { PasteItem } from "./pasteItem";

/** Every pasted image, to pick which one to preview or drop one before attaching. */
export function PasteThumbnails({
  items,
  selectedId,
  disabled,
  onSelect,
  onRemove,
}: {
  items: PasteItem[];
  selectedId: number;
  disabled: boolean;
  onSelect: (id: number) => void;
  onRemove: (id: number) => void;
}) {
  return (
    <ul className="paste-preview-thumbs" aria-label="Pasted images">
      {items.map((item, index) => (
        <li key={item.id} className={item.id === selectedId ? "selected" : undefined}>
          <button type="button" className="paste-preview-thumb" aria-label={`Image ${index + 1}`}
            aria-current={item.id === selectedId} disabled={disabled} onClick={() => onSelect(item.id)}>
            <img src={item.url} alt="" draggable={false} />
            {item.shapes.length ? <span className="paste-preview-marked" aria-label="Annotated" /> : null}
          </button>
          <button type="button" className="paste-preview-remove" aria-label={`Remove image ${index + 1}`}
            title="Don't attach" data-native-enter disabled={disabled} onClick={() => onRemove(item.id)}>
            ✕
          </button>
        </li>
      ))}
    </ul>
  );
}
