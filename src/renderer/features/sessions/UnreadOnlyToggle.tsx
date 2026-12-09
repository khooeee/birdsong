/** The rail filter's Unread only switch: a dot, hollow when off and filled when on. */
export function UnreadOnlyToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="rail-filter-unread"
      aria-pressed={on}
      aria-label="Unread only"
      data-tooltip={on ? "Show all sessions" : "Show unread and running"}
      onClick={onToggle}
    >
      <span className="rail-filter-unread-dot" aria-hidden="true" />
    </button>
  );
}
