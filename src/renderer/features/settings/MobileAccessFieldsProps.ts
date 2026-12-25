import type { RemoteStatus } from "../../../shared/remoteStatus";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";

/** One way for the phones to reach this computer, in Settings → Mobile. */
export type MobileAccessFieldsProps = SettingsFieldsProps & {
  status: RemoteStatus | null;
  /** Turns it on or off at once, unlike the rest of the modal. */
  onToggle: (enabled: boolean) => void;
};
