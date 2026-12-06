import { LineIcon } from "../icons/LineIcon";

/** A clock with a back arrow: Find in History, as on iOS (clock.arrow.circlepath) and Daylight. */
export function FindHistoryIcon() {
  return (
    <LineIcon size={16}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
      <path d="M12 7v5l4 2" />
    </LineIcon>
  );
}
