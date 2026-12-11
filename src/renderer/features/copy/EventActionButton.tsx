import type { MouseEvent, ReactNode } from "react";
import "./eventActionButton.css";

type Props = {
  /** Accessible name, and the tooltip unless `tooltip` is set. */
  label: string;
  /** Tooltip that says more than the label, such as a shortcut. */
  tooltip?: string;
  /** `aria-keyshortcuts` value, e.g. "Meta+R Control+R". */
  keys?: string;
  /** Classes after `event-action`: a state such as `copied` or `error`, or a variant. */
  className?: string;
  disabled?: boolean;
  pressed?: boolean;
  hasPopup?: "dialog";
  expanded?: boolean;
  /** Runs on click; the click never reaches the message or header beneath. */
  onAction: (event: MouseEvent<HTMLButtonElement>) => void;
  children: ReactNode;
};

/** Small icon button for message and panel-header actions, with an instant centered tooltip. */
export function EventActionButton({
  label, tooltip = label, keys, className, disabled, pressed, hasPopup, expanded, onAction, children,
}: Props) {
  return (
    <button
      type="button"
      className={className ? `event-action ${className}` : "event-action"}
      aria-label={label}
      aria-pressed={pressed}
      aria-haspopup={hasPopup}
      aria-expanded={expanded}
      aria-keyshortcuts={keys}
      data-tooltip={tooltip}
      data-tooltip-align="center"
      disabled={disabled}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onAction(event);
      }}
    >
      {children}
    </button>
  );
}
