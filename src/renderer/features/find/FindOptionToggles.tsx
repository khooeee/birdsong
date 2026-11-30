import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { findOptions, type FindOptions } from "./findOptions";

const TOGGLES = [
  { key: "matchCase", label: "Match Case", glyph: "Aa" },
  { key: "wholeWord", label: "Match Whole Word", glyph: <span className="find-whole-word-glyph">ab</span> },
] as const;

/** Match Case / Match Whole Word buttons in the find bar. */
export function FindOptionToggles({ options }: { options: FindOptions }) {
  const hint = useKeybindingHints();
  return TOGGLES.map(({ key, label, glyph }) => (
    <button
      key={key}
      type="button"
      className="btn find-toggle"
      aria-label={label}
      aria-pressed={options[key]}
      data-tooltip={hint(key, label).tooltip}
      aria-keyshortcuts={hint(key).keys}
      // Keep focus in the input so Enter still steps through matches.
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => findOptions.toggle(key)}
    >
      {glyph}
    </button>
  ));
}
