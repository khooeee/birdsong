import { createPortal } from "react-dom";
import { hasTag } from "../../../shared/hasTag";
import { useAnchoredPopover } from "../shortcuts/useAnchoredPopover";
import { TagIcon } from "./TagIcon";
import "../settings/menus.css";
import "./tagFilterMenu.css";

/** The rail filter's tag button: a checklist of the tags in use, and how many are checked. */
export function TagFilterMenu({ tags, selected, onChange }: {
  tags: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
}) {
  const { pos, open, buttonRef, popoverRef, toggle } = useAnchoredPopover();

  const toggleTag = (tag: string) => onChange(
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
        onClick={toggle}
      >
        <TagIcon />
        {selected.length > 0 && <span className="rail-filter-tag-count">{selected.length}</span>}
      </button>
      {pos && createPortal(
        <div ref={popoverRef} className="settings-menu tag-filter-menu" role="menu" aria-label="Filter by tag" style={pos}>
          {tags.map((tag) => {
            const checked = hasTag(selected, tag);
            return (
              <button key={tag.toLowerCase()} type="button" role="menuitemcheckbox" aria-checked={checked}
                className="settings-item" onClick={() => toggleTag(tag)}>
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
