import { LineIcon } from "../icons/LineIcon";

/** A calendar: the More menu's Crons item. */
export function CalendarIcon() {
  return (
    <LineIcon size={16}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4m8-4v4M3 10h18" />
      <path d="M8 15h2m4 0h2" />
    </LineIcon>
  );
}
