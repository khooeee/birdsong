import type { MouseEvent, ReactNode } from "react";
import "./eventActionButton.css";

type Props = {
  /** Tooltip and accessible name. */
  label: string;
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
export function EventActionButton({ label, className, disabled, pressed, hasPopup, expanded, onAction, children }: Props) {
  return (
    <button
      type="button"
      className={className ? `event-action ${className}` : "event-action"}
      aria-label={label}
      aria-pressed={pressed}
      aria-haspopup={hasPopup}
      aria-expanded={expanded}
      data-tooltip={label}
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
