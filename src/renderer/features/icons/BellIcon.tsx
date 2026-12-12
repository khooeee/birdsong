import { LineIcon } from "./LineIcon";

/** The outline bell used for group wakes on all three apps. */
export function BellIcon() {
  return (
    <LineIcon size={16}>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z" />
      <path d="M10 21a2.3 2.3 0 0 0 4 0" />
    </LineIcon>
  );
}
