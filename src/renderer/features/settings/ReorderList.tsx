import { useState, type DragEvent, type ReactNode } from "react";
import "./reorderList.css";

interface Props<Item> {
  items: readonly Item[];
  itemKey: (item: Item) => string;
  /** The item's name, for its grip's accessible label. */
  itemLabel: (item: Item) => string;
  className: string;
  disabled: boolean;
  onReorder: (items: Item[]) => void;
  /** The row after its grip. */
  children: (item: Item, index: number) => ReactNode;
}

/** A settings list reordered by dragging a row's grip, or with ↑ and ↓ while the grip has focus. */
export function ReorderList<Item>({ items, itemKey, itemLabel, className, disabled, onReorder, children }: Props<Item>) {
  const [drag, setDrag] = useState<number>();
  const [before, setBefore] = useState<number>();

  function move(from: number, to: number) {
    if (disabled || from === to || to < 0 || to >= items.length) return;
    onReorder(items.toSpliced(from, 1).toSpliced(to, 0, items[from]));
  }

  function position(event: DragEvent, index: number) {
    const { top, height } = event.currentTarget.getBoundingClientRect();
    return event.clientY < top + height / 2 ? index : index + 1;
  }

  function clearDrag() {
    setDrag(undefined);
    setBefore(undefined);
  }

  return (
    <ul className={`reorder-list ${className}`}>
      {items.map((item, index) => (
        <li key={itemKey(item)} className={before === index ? "drop-above" :
          before === items.length && index === before - 1 ? "drop-below" : undefined}
          onDragOver={(event) => {
            if (drag === undefined) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
            setBefore(position(event, index));
          }}
          onDrop={(event) => {
            if (drag === undefined) return;
            event.preventDefault();
            const target = position(event, index);
            move(drag, target > drag ? target - 1 : target);
            clearDrag();
          }}>
          <button type="button" draggable={!disabled} disabled={disabled} className="reorder-grip"
            aria-label={`Reorder ${itemLabel(item)} with the up and down arrows`}
            data-tooltip="Drag or use ↑ and ↓ to reorder"
            onKeyDown={(event) => {
              if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
              event.preventDefault();
              move(index, index + (event.key === "ArrowUp" ? -1 : 1));
            }}
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("text/plain", itemKey(item));
              setDrag(index);
            }}
            onDragEnd={clearDrag}>⠿</button>
          {children(item, index)}
        </li>
      ))}
    </ul>
  );
}
