import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { hasTag } from "../../../shared/hasTag";
import { isBareEscape } from "../shortcuts/isBareEscape";
import { TagIcon } from "./TagIcon";
import "../settings/menus.css";
import "./tagFilterMenu.css";

/** The rail filter's tag button: a checklist of the tags in use, and how many are checked. */
export function TagFilterMenu({ tags, selected, onChange }: {
  tags: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
}) {
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const open = pos !== null;

  useEffect(() => {
    if (!open) return;
    const close = () => setPos(null);
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!buttonRef.current?.contains(target) && !menuRef.current?.contains(target)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (!isBareEscape(event)) return;
      event.preventDefault();
      close();
      buttonRef.current?.focus();
    };
    window.addEventListener("resize", close);
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", close);
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = (tag: string) => onChange(
    hasTag(selected, tag)
      ? selected.filter((item) => item.toLowerCase() !== tag.toLowerCase())
      : [...selected, tag],
  );

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`rail-filter-tags${selected.length ? " on" : ""}`}
        aria-label={selected.length ? `Filter by tag, ${selected.length} selected` : "Filter by tag"}
        aria-haspopup="menu"
        aria-expanded={open}
        data-tooltip="Filter by tag"
        onClick={(event) => {
          const { left, bottom } = event.currentTarget.getBoundingClientRect();
          setPos(open ? null : { left, top: bottom + 4 });
        }}
      >
        <TagIcon />
        {selected.length || null}
      </button>
      {pos && createPortal(
        <div ref={menuRef} className="settings-menu tag-filter-menu" role="menu" aria-label="Filter by tag" style={pos}>
          {tags.map((tag) => {
            const checked = hasTag(selected, tag);
            return (
              <button key={tag.toLowerCase()} type="button" role="menuitemcheckbox" aria-checked={checked}
                className="settings-item" onClick={() => toggle(tag)}>
                <span className="tag-filter-check" aria-hidden="true">{checked ? "✓" : ""}</span>
                <span className="tag-filter-name" title={tag}>{tag}</span>
              </button>
            );
          })}
          {selected.length > 0 && (
            <>
              <div className="context-separator" role="separator" />
              <button type="button" role="menuitem" className="settings-item" onClick={() => onChange([])}>
                <span className="tag-filter-check" aria-hidden="true" />
                Clear
              </button>
            </>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}
