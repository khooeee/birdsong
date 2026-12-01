import { CopyIcon } from "./CopyIcon";
import { FlashActionButton } from "./FlashActionButton";

/** Copies markdown to the clipboard; `text` may build the document only when clicked. */
export function CopyMarkdownButton({
  text,
  label = "Copy Markdown",
}: {
  text: string | (() => string);
  label?: string;
}) {
  return (
    <FlashActionButton
      label={label}
      doneLabel="Copied"
      errorLabel="Copy failed"
      icon={<CopyIcon />}
      run={() => navigator.clipboard.writeText(typeof text === "function" ? text() : text)}
    />
  );
}
