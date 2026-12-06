import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";
import { annotationFont } from "./annotationFont";

/**
 * No box, padding or focus ring, so the typed text sits exactly where the finished mark is drawn.
 * Inline because the dialog's `.modal input` rules (padding, border, focus ring) outrank a class.
 * `lineHeight` follows `font`, whose shorthand would otherwise reset it to normal.
 */
const BARE_FIELD: CSSProperties = {
  lineHeight: 1,
  margin: 0,
  padding: 0,
  border: 0,
  borderRadius: 0,
  outline: "none",
  boxShadow: "none",
  background: "transparent",
};

/**
 * Where a text mark is being typed, in display pixels over the image.
 * Enter or clicking away keeps the text; Escape drops it without closing the dialog.
 */
export function TextAnnotationInput({
  left,
  top,
  fontSize,
  color,
  onCommit,
  onCancel,
}: {
  left: number;
  top: number;
  fontSize: number;
  color: string;
  onCommit: (text: string) => void;
  onCancel: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" && event.key !== "Escape") return;
    // Without preventDefault the native dialog would also take Escape as Cancel.
    event.preventDefault();
    event.stopPropagation();
    const field = event.currentTarget;
    if (event.key === "Enter") onCommit(field.value);
    else onCancel();
    // Hand focus back to the dialog so its keys (Enter, undo) keep working. The blur this causes is a no-op.
    field.closest("dialog")?.focus();
  };

  return (
    <input
      ref={input}
      className="paste-text-input"
      aria-label="Annotation text"
      spellCheck={false}
      style={{ left, top, color, font: annotationFont(fontSize), ...BARE_FIELD }}
      onKeyDown={onKeyDown}
      onBlur={(event) => onCommit(event.currentTarget.value)}
    />
  );
}
