import { SnoozeTypeList } from "./SnoozeTypeList";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";

export function SnoozeSettingsFields(props: SettingsFieldsProps) {
  return <SnoozeTypeList {...props} />;
}
