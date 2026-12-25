#pragma once

#include <Arduino.h>
#include "ShownSession.h"

enum class UiState {
  Unpaired,
  PairingCode,
  Searching,
  Idle,
  Connecting,
  Listening,
  Muted,
  Thinking,
  Speaking,
  Error,
};

enum class TapAction {
  None,
  Primary,   // Talk / Mute / Unmute / Interrupt
  HangUp,    // Hang up / Cancel
  Up,        // Previous session
  Down,      // Next session
};

struct TalkView {
  UiState state;
  ShownSession session;
  /** The code while pairing, or why the call failed. */
  String message;
  bool linked;

  bool operator==(const TalkView& other) const {
    return state == other.state && session == other.session && message == other.message && linked == other.linked;
  }
};

class TalkScreen {
 public:
  void begin();
  void render(const TalkView& view);
  TapAction hitTest(int16_t x, int16_t y, UiState state) const;

 private:
  void drawHeader(const TalkView& view);
  void drawMessage(const char* title, const char* line1, const char* line2);
  void drawPairingCode(const String& code);
  void drawSession(const TalkView& view);
  void drawArrow(int16_t y, bool up);
  void drawButtons(UiState state);
  void drawButton(int16_t x, int16_t width, const char* label, uint16_t color);

  TalkView last_;
  bool drawn_ = false;
};
