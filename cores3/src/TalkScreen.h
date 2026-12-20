#pragma once

#include <Arduino.h>

enum class UiState {
  NeedsSetup,
  WifiConnecting,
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
  void render(UiState state, const String& subtitle, bool wifiOk);
  TapAction hitTest(int16_t x, int16_t y, UiState state) const;

 private:
  void drawHeader(const String& subtitle, bool wifiOk);
  void drawSingleButton(const char* label, uint16_t color, uint16_t textColor);
  void drawCallButtons(const char* leftLabel, uint16_t leftColor, const char* rightLabel, uint16_t rightColor);

  UiState lastState_ = UiState::NeedsSetup;
  String lastSubtitle_;
  bool lastWifi_ = false;
  bool drawn_ = false;
};
