import { LineIcon } from "../icons/LineIcon";

/** Three horizontal dots: the rail's More menu, as on iOS and Daylight. */
export function MeatballIcon() {
  return (
    <LineIcon size={18} fill="currentColor" stroke="none">
      <circle cx="5" cy="12" r="1.75" />
      <circle cx="12" cy="12" r="1.75" />
      <circle cx="19" cy="12" r="1.75" />
    </LineIcon>
  );
}
