import { LineIcon } from "./LineIcon";

/** A shell prompt: a command that runs in the background. */
export function TerminalIcon() {
  return (
    <LineIcon strokeWidth="2">
      <path d="m5 7 5 5-5 5" />
      <path d="M13 17h6" />
    </LineIcon>
  );
}
