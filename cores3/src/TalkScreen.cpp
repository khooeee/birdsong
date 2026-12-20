#include "TalkScreen.h"
#include <M5Unified.h>

namespace {
constexpr uint16_t kBg = 0x0841;       // deep charcoal
constexpr uint16_t kSurface = 0x18E3;
constexpr uint16_t kText = 0xFFFF;
constexpr uint16_t kMutedText = 0xAD55;
constexpr uint16_t kGreen = 0x1D8B;    // Talk / ready
constexpr uint16_t kBlue = 0x243E;     // Listening
constexpr uint16_t kAmber = 0xFBE0;    // Muted
constexpr uint16_t kPurple = 0x79FE;   // Thinking
constexpr uint16_t kTeal = 0x0E73;     // Speaking
constexpr uint16_t kRed = 0xD1A7;      // Hang up / error

constexpr int16_t kBtnY = 162;
constexpr int16_t kBtnH = 56;
constexpr int16_t kSingleX = 50;
constexpr int16_t kSingleW = 220;
constexpr int16_t kLeftX = 20;
constexpr int16_t kRightX = 168;
constexpr int16_t kHalfW = 132;
}

void TalkScreen::begin() {
  M5.Display.setRotation(1);
  M5.Display.fillScreen(kBg);
  M5.Display.setTextDatum(middle_center);
}

void TalkScreen::render(UiState state, const String& subtitle, bool wifiOk) {
  if (drawn_ && state == lastState_ && subtitle == lastSubtitle_ && wifiOk == lastWifi_) return;
  drawn_ = true;
  lastState_ = state;
  lastSubtitle_ = subtitle;
  lastWifi_ = wifiOk;

  M5.Display.startWrite();
  M5.Display.fillScreen(kBg);
  drawHeader(subtitle, wifiOk);

  M5.Display.setTextDatum(middle_center);
  switch (state) {
    case UiState::NeedsSetup:
      M5.Display.setTextColor(kText, kBg);
      M5.Display.setFont(&fonts::FreeSansBold12pt7b);
      M5.Display.drawString("Setup needed", 160, 96);
      M5.Display.setFont(&fonts::FreeSans9pt7b);
      M5.Display.setTextColor(kMutedText, kBg);
      M5.Display.drawString("Run cores3/setup.sh", 160, 134);
      M5.Display.drawString("over USB-C from your Mac", 160, 160);
      break;

    case UiState::WifiConnecting:
      M5.Display.setTextColor(kText, kBg);
      M5.Display.setFont(&fonts::FreeSansBold12pt7b);
      M5.Display.drawString("Connecting Wi-Fi", 160, 110);
      M5.Display.setFont(&fonts::FreeSans9pt7b);
      M5.Display.setTextColor(kMutedText, kBg);
      M5.Display.drawString(subtitle.c_str(), 160, 145);
      break;

    case UiState::Idle:
      M5.Display.fillCircle(160, 96, 36, kSurface);
      M5.Display.drawCircle(160, 96, 36, kGreen);
      M5.Display.setTextColor(kText, kSurface);
      M5.Display.setFont(&fonts::FreeSansBold9pt7b);
      M5.Display.drawString("HOME", 160, 96);
      drawSingleButton("Talk", kGreen, kText);
      break;

    case UiState::Connecting:
      M5.Display.setTextColor(kText, kBg);
      M5.Display.setFont(&fonts::FreeSansBold12pt7b);
      M5.Display.drawString("Connecting...", 160, 102);
      drawSingleButton("Cancel", kSurface, kText);
      break;

    case UiState::Listening:
      M5.Display.fillCircle(160, 94, 34, kBlue);
      M5.Display.setTextColor(kText, kBg);
      M5.Display.setFont(&fonts::FreeSansBold12pt7b);
      M5.Display.drawString("Listening", 160, 140);
      drawCallButtons("Mute", kSurface, "Hang up", kRed);
      break;

    case UiState::Muted:
      M5.Display.fillCircle(160, 94, 34, kAmber);
      M5.Display.setTextColor(kText, kBg);
      M5.Display.setFont(&fonts::FreeSansBold12pt7b);
      M5.Display.drawString("Muted", 160, 140);
      drawCallButtons("Unmute", kGreen, "Hang up", kRed);
      break;

    case UiState::Thinking:
      M5.Display.fillCircle(160, 94, 34, kPurple);
      M5.Display.setTextColor(kText, kBg);
      M5.Display.setFont(&fonts::FreeSansBold12pt7b);
      M5.Display.drawString("Thinking", 160, 140);
      drawCallButtons("Mute", kSurface, "Hang up", kRed);
      break;

    case UiState::Speaking:
      M5.Display.fillCircle(160, 94, 34, kTeal);
      M5.Display.setTextColor(kText, kBg);
      M5.Display.setFont(&fonts::FreeSansBold12pt7b);
      M5.Display.drawString("Speaking", 160, 140);
      drawCallButtons("Interrupt", kSurface, "Hang up", kRed);
      break;

    case UiState::Error:
      M5.Display.setTextColor(kRed, kBg);
      M5.Display.setFont(&fonts::FreeSansBold12pt7b);
      M5.Display.drawString("Call failed", 160, 86);
      M5.Display.setFont(&fonts::FreeSans9pt7b);
      M5.Display.setTextColor(kMutedText, kBg);
      M5.Display.drawString(subtitle.substring(0, 34).c_str(), 160, 122);
      drawSingleButton("Try again", kGreen, kText);
      break;
  }
  M5.Display.endWrite();
}

TapAction TalkScreen::hitTest(int16_t x, int16_t y, UiState state) const {
  if (y < kBtnY - 10 || y > kBtnY + kBtnH + 10) return TapAction::None;
  switch (state) {
    case UiState::Idle:
    case UiState::Error:
      return (x >= kSingleX && x <= kSingleX + kSingleW) ? TapAction::Primary : TapAction::None;
    case UiState::Connecting:
      return (x >= kSingleX && x <= kSingleX + kSingleW) ? TapAction::HangUp : TapAction::None;
    case UiState::Listening:
    case UiState::Muted:
    case UiState::Thinking:
    case UiState::Speaking:
      if (x >= kLeftX && x <= kLeftX + kHalfW) return TapAction::Primary;
      if (x >= kRightX && x <= kRightX + kHalfW) return TapAction::HangUp;
      return TapAction::None;
    default:
      return TapAction::None;
  }
}

void TalkScreen::drawHeader(const String& subtitle, bool wifiOk) {
  M5.Display.setTextDatum(middle_left);
  M5.Display.setFont(&fonts::FreeSans9pt7b);
  M5.Display.setTextColor(kMutedText, kBg);
  M5.Display.drawString("Birdsong", 18, 22);
  M5.Display.fillCircle(296, 22, 6, wifiOk ? kGreen : kRed);
  if (subtitle.length() > 0 && lastState_ != UiState::Error && lastState_ != UiState::WifiConnecting) {
    M5.Display.setTextDatum(middle_right);
    M5.Display.drawString(subtitle.substring(0, 18).c_str(), 280, 22);
  }
}

void TalkScreen::drawSingleButton(const char* label, uint16_t color, uint16_t textColor) {
  M5.Display.fillRoundRect(kSingleX, kBtnY, kSingleW, kBtnH, 14, color);
  M5.Display.setTextDatum(middle_center);
  M5.Display.setFont(&fonts::FreeSansBold12pt7b);
  M5.Display.setTextColor(textColor, color);
  M5.Display.drawString(label, kSingleX + kSingleW / 2, kBtnY + kBtnH / 2);
}

void TalkScreen::drawCallButtons(const char* leftLabel, uint16_t leftColor, const char* rightLabel, uint16_t rightColor) {
  M5.Display.fillRoundRect(kLeftX, kBtnY, kHalfW, kBtnH, 14, leftColor);
  M5.Display.setTextDatum(middle_center);
  M5.Display.setFont(&fonts::FreeSansBold9pt7b);
  M5.Display.setTextColor(kText, leftColor);
  M5.Display.drawString(leftLabel, kLeftX + kHalfW / 2, kBtnY + kBtnH / 2);

  M5.Display.fillRoundRect(kRightX, kBtnY, kHalfW, kBtnH, 14, rightColor);
  M5.Display.setTextColor(kText, rightColor);
  M5.Display.drawString(rightLabel, kRightX + kHalfW / 2, kBtnY + kBtnH / 2);
}
