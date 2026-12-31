import { modifierOrder } from "./resolveKeybinding";

export const punctuation = {
  Backquote: "`", Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]",
  Backslash: "\\", Semicolon: ";", Quote: "'", Comma: ",", Period: ".", Slash: "/",
} as const;

const punctuationByKey = new Map<string, string>(Object.entries(punctuation).map(([code, key]) => [key, code]));
const namedKeys = /^(?:[A-Z0-9]|F(?:[1-9]|1[0-2])|Arrow(?:Up|Down|Left|Right)|Tab|Enter|Escape|Home|End|PageUp|PageDown|Space)$/;

export function isBindingKey(key: string): boolean {
  return namedKeys.test(key) || Object.hasOwn(punctuation, key);
}

type KeyInput = {
  key: string;
  code: string;
  control: boolean;
  alt: boolean;
  shift: boolean;
  meta: boolean;
};

export function keyChord(input: KeyInput): string | null {
  const { code, key } = input;
  const token = /^[a-z0-9]$/i.test(key) ? key.toUpperCase() : key === " " ? "Space"
    : isBindingKey(key) ? key
    : punctuationByKey.get(key) ?? (Object.hasOwn(punctuation, code) ? code : undefined)
      ?? (/^Key[A-Z]$/.test(code) ? code.slice(3) : /^Digit[0-9]$/.test(code) ? code.slice(5) : undefined);
  if (!token) return null;
  const pressed = [input.control, input.alt, input.shift, input.meta];
  return [...modifierOrder.filter((_modifier, index) => pressed[index]), token].join("+");
}
