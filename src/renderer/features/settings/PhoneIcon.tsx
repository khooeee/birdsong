import { LineIcon } from "../icons/LineIcon";

export function PhoneIcon({ size = 18 }: { size?: number }) {
  return (
    <LineIcon size={size}>
      <rect x="6" y="2" width="12" height="20" rx="2.5" />
      <path d="M11 18h2" />
    </LineIcon>
  );
}
