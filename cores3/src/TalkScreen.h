#pragma once

#include <Arduino.h>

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
};

class TalkScreen {
 public:
  void begin();
  /** `subtitle` is the code itself while pairing. */
  void render(UiState state, const String& subtitle, bool linked);
  TapAction hitTest(int16_t x, int16_t y, UiState state) const;

 private:
  void drawHeader(const String& subtitle, bool linked);
  void drawMessage(const char* title, const char* line1, const char* line2);
  void drawSingleButton(const char* label, uint16_t color, uint16_t textColor);
  void drawCallButtons(const char* leftLabel, uint16_t leftColor, const char* rightLabel, uint16_t rightColor);

  UiState lastState_ = UiState::Unpaired;
  String lastSubtitle_;
  bool lastLinked_ = false;
  bool drawn_ = false;
};
