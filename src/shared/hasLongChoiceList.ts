import { configChoices, type SessionConfigSelect } from "./sessionConfigSelect";

/** More choices than this get a filter box. */
const LONG_LIST = 10;

/** Whether a picker offers too many choices to scan, so desktop shows its filterable list instead of a native menu. */
export function hasLongChoiceList(option: SessionConfigSelect): boolean {
  return configChoices(option).length > LONG_LIST;
}
