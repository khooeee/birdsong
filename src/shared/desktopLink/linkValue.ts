import { isRecord } from "../isRecord";

const TAG = "$birdsong";

/**
 * Arguments and results between two desktops, as JSON. JSON has no bytes, and turns an undefined argument into null,
 * so those two are tagged. Only the value itself is checked: nothing nests them.
 */
export const linkValue = {
  encode(value: unknown): unknown {
    if (value === undefined) return { [TAG]: "undefined" };
    if (value instanceof Uint8Array) {
      const base64 = Buffer.from(value.buffer, value.byteOffset, value.byteLength).toString("base64");
      return { [TAG]: "bytes", base64 };
    }
    return value;
  },

  decode(value: unknown): unknown {
    if (!isRecord(value) || !(TAG in value)) return value;
    if (value[TAG] === "bytes" && typeof value.base64 === "string") return new Uint8Array(Buffer.from(value.base64, "base64"));
    return undefined;
  },
};
