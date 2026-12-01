import { FlashActionButton } from "./FlashActionButton";
import { LineIcon } from "../icons/LineIcon";

/** Opens a save dialog and writes markdown to a `.md` file. `text` may be a function so callers build it only on click. */
export function SaveMarkdownButton({
  text,
  nameHint,
  label = "Save Message as Markdown",
}: {
  text: string | (() => string);
  /** Default file name source; the text's first line when omitted. */
  nameHint?: string;
  /** Tooltip at rest; headers that save a whole transcript pass their own. */
  label?: string;
}) {
  // No "saving" state: the dialog is window-modal, so the button cannot be clicked again meanwhile.
  return (
    <FlashActionButton
      label={label}
      doneLabel="Saved"
      errorLabel="Save failed"
      icon={<SaveIcon />}
      run={() => window.birdsong.saveMarkdown(typeof text === "function" ? text() : text, nameHint)}
    />
  );
}

function SaveIcon() {
  return (
    <LineIcon>
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </LineIcon>
  );
}
