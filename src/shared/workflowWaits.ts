import { SNOOZE_TYPES, type SnoozeType } from "./snoozeTypes";

type Wait = Exclude<SnoozeType, { workflow: null }>;

/** All supported waits, including types hidden from the picker in previously saved workflows. */
export const WORKFLOW_WAITS = Object.fromEntries(
  SNOOZE_TYPES.flatMap(({ key, workflow }) => workflow ? [[key, workflow]] : []),
) as Record<Wait["key"], Wait["workflow"]>;
