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

struct BatteryStatus {
  /** 0-100, or -1 when no battery reading is available. */
  int level = -1;
  bool charging = false;

  bool operator==(const BatteryStatus& other) const {
    return level == other.level && charging == other.charging;
  }
};

struct TalkView {
  UiState state;
  ShownSession session;
  /** The code while pairing, or why the call failed. */
  String message;
  bool linked;
  BatteryStatus battery;

  bool operator==(const TalkView& other) const {
    return state == other.state && session == other.session && message == other.message && linked == other.linked &&
           battery == other.battery;
  }
};

class TalkScreen {
 public:
  void begin();
  void render(const TalkView& view);
  TapAction hitTest(int16_t x, int16_t y, UiState state) const;

 private:
  void drawHeader(const TalkView& view);
  int16_t drawBattery(int16_t right, const BatteryStatus& battery);
  void drawMessage(const char* title, const char* line1, const char* line2);
  void drawPairingCode(const String& code);
  void drawSession(const TalkView& view);
  void drawArrow(int16_t y, bool up);
  void drawButtons(UiState state);
  void drawButton(int16_t x, int16_t width, const char* label, uint16_t color);

  TalkView last_;
  bool drawn_ = false;
};
