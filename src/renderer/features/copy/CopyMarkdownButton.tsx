import { CheckIcon } from "./CheckIcon";
import { CopyIcon } from "./CopyIcon";
import { useFlash } from "./useFlash";
import "./eventActionButton.css";

/** Copies markdown to the clipboard; `text` may build the document only when clicked. */
export function CopyMarkdownButton({
  text,
  label = "Copy Markdown",
}: {
  text: string | (() => string);
  label?: string;
}) {
  const [result, flash] = useFlash<"copied" | "error">();
  const tooltip = result === "copied" ? "Copied" : result === "error" ? "Copy failed" : label;

  return (
    <button
      type="button"
      className={`event-action${result === "copied" ? " copied" : ""}${result === "error" ? " error" : ""}`}
      aria-label={tooltip}
      data-tooltip={tooltip}
      data-tooltip-align="center"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void (async () => {
          try {
            await navigator.clipboard.writeText(typeof text === "function" ? text() : text);
            flash("copied");
          } catch (err) {
            console.error(err);
            flash("error");
          }
        })();
      }}
    >
      {result === "copied" ? <CheckIcon /> : <CopyIcon />}
    </button>
  );
}
