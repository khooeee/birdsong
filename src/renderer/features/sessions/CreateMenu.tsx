import { useId, useRef, type KeyboardEvent } from "react";
import { ChevronIcon } from "../explorer/ChevronIcon";
import "../settings/menus.css";
import "../settings/settingsShortcuts.css";
import { isBareEscape } from "../shortcuts/isBareEscape";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { useModalShortcut } from "../shortcuts/useModalShortcut";
import { SessionRailMenuItem } from "./SessionRailMenuItem";
import "./createMenu.css";

/**
 * The arrow on New Session's Create button. Its menu has Create as Todo, which keeps the prompt in the new session
 * without sending it to the agent.
 */
export function CreateMenu({ disabled, todoDisabled, onCreateTodo }: {
  disabled: boolean;
  todoDisabled: boolean;
  onCreateTodo: () => void;
}) {
  const menuId = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  const { shortcut, keys } = useKeybindingHints()("createTodo");
  const itemDisabled = disabled || todoDisabled;
  const close = () => menuRef.current?.hidePopover();
  const createTodo = () => {
    close();
    onCreateTodo();
  };
  // While Create as Todo is disabled the shortcut still belongs to it, so its Enter never sends the prompt.
  useModalShortcut("createTodo", () => {
    if (!itemDisabled) createTodo();
  });

  const onKeyDown = (event: KeyboardEvent) => {
    if (isBareEscape(event) && menuRef.current?.matches(":popover-open")) {
      event.preventDefault();
      // Close only the menu: Escape also cancels the dialog.
      event.stopPropagation();
      close();
    } else if (event.key === "Enter" && event.repeat) {
      // Holding Enter on the arrow opens the menu, and must not go on to pick from it.
      event.preventDefault();
    }
  };

  return (
    <>
      <button
        type="button"
        className="btn primary create-menu-arrow"
        aria-label="More ways to create"
        aria-haspopup="menu"
        data-tooltip="More ways to create"
        data-tooltip-align="end"
        popoverTarget={menuId}
        disabled={disabled}
        onKeyDown={onKeyDown}
      >
        <ChevronIcon />
      </button>
      <div
        ref={menuRef}
        id={menuId}
        popover="auto"
        role="menu"
        aria-label="More ways to create"
        className="context-menu create-menu"
        tabIndex={-1}
        onKeyDown={onKeyDown}
        onToggle={(event) => {
          if (event.newState !== "open") return;
          const menu = event.currentTarget;
          (menu.querySelector<HTMLElement>("button:enabled") ?? menu).focus();
        }}
      >
        <SessionRailMenuItem
          label="Create as Todo"
          shortcut={shortcut}
          keys={keys}
          disabled={itemDisabled}
          onSelect={onCreateTodo}
          onDismiss={close}
        />
      </div>
    </>
  );
}
