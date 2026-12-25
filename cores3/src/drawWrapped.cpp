#include "drawWrapped.h"
#include <M5Unified.h>

namespace {
/** Whether `text[at]` starts a character, rather than continuing a multi-byte one. */
bool startsCharacter(const String& text, unsigned at) {
  return at >= text.length() || (static_cast<uint8_t>(text[at]) & 0xC0) != 0x80;
}

/** How many bytes of `text` fit in `width` pixels, in whole characters. */
unsigned fittingBytes(const String& text, int16_t width) {
  unsigned fits = 0;
  for (unsigned end = 1; end <= text.length(); ++end) {
    if (!startsCharacter(text, end)) continue;
    if (M5.Display.textWidth(text.substring(0, end).c_str()) > width) break;
    fits = end;
  }
  return fits;
}

String shortened(const String& text, int16_t width) {
  if (fittingBytes(text, width) == text.length()) return text;
  String start = text.substring(0, fittingBytes(text, width - M5.Display.textWidth("...")));
  start.trim();
  return start + "...";
}
}

void drawWrapped(const String& text, int16_t x, int16_t y, int16_t width, int16_t lineHeight) {
  M5.Display.setTextDatum(middle_left);
  unsigned split = fittingBytes(text, width);
  if (split == text.length()) {
    M5.Display.drawString(text.c_str(), x, y);
    return;
  }
  // Break at a space, unless the first word alone is too long.
  const int space = text.lastIndexOf(' ', split);
  if (space > 0) split = space;
  String rest = text.substring(split);
  rest.trim();
  M5.Display.drawString(text.substring(0, split).c_str(), x, y - lineHeight / 2);
  M5.Display.drawString(shortened(rest, width).c_str(), x, y + lineHeight / 2);
}
