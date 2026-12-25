#pragma once

#include <Arduino.h>

/**
 * Draws `text` in the display's current font over one or two lines, centered on `y`, and shortens it with "..." if it
 * needs more.
 */
void drawWrapped(const String& text, int16_t x, int16_t y, int16_t width, int16_t lineHeight);
