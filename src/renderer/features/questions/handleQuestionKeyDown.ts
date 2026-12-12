import type { KeyboardEvent } from "react";

/** Move focus between choices and let Enter activate the focused button normally. */
export function handleQuestionKeyDown(
  event: KeyboardEvent<HTMLDivElement>,
  pick: (value: string) => void,
): void {
  if (event.defaultPrevented || event.nativeEvent.isComposing) return;
  if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;

  const { key, target, currentTarget, repeat } = event;
  if (key === "Enter") {
    // Holding Enter can otherwise pick the first option on the next step.
    if (repeat) event.preventDefault();
    return;
  }

  const isArrow = key === "ArrowUp" || key === "ArrowDown";
  if (!isArrow && !/^[1-9]$/.test(key)) return;
  const choices = Array.from(currentTarget.querySelectorAll<HTMLButtonElement | HTMLInputElement>("[data-question-choice]"));
  if (isArrow) {
    const index = choices.findIndex((choice) => choice === target);
    if (index < 0) return;
    event.preventDefault();
    choices[index + (key === "ArrowUp" ? -1 : 1)]?.focus();
    return;
  }

  if ((target as HTMLElement).matches("input, textarea")) return;
  const choice = choices[Number(key) - 1];
  if (!choice || choice.disabled) return;
  event.preventDefault();
  if (repeat) return;
  choice.focus();
  if (choice.tagName === "BUTTON") pick(choice.value);
}
