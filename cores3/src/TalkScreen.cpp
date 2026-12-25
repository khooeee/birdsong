#include "TalkScreen.h"
#include <M5Unified.h>
#include <algorithm>
#include "drawWrapped.h"

namespace {
constexpr uint16_t kBg = 0x0841;       // deep charcoal
constexpr uint16_t kSurface = 0x18E3;
constexpr uint16_t kText = 0xFFFF;
constexpr uint16_t kMutedText = 0xAD55;
constexpr uint16_t kGreen = 0x1D8B;    // Talk / ready
constexpr uint16_t kBlue = 0x243E;     // Listening
constexpr uint16_t kAmber = 0xFBE0;    // Muted / needs attention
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

constexpr int16_t kArrowX = 256;
constexpr int16_t kArrowW = 52;
constexpr int16_t kArrowH = 50;
constexpr int16_t kUpY = 42;
constexpr int16_t kDownY = 98;

constexpr int16_t kTextX = 18;
constexpr int16_t kTextW = kArrowX - kTextX - 12;
constexpr int16_t kTitleY = 76;
constexpr int16_t kStatusY = 126;
constexpr int16_t kStatusTextX = 46;

bool isSessionState(UiState state) {
  return state != UiState::Unpaired && state != UiState::PairingCode && state != UiState::Searching;
}

struct Status {
  const char* label;
  uint16_t color;
};

Status callStatus(UiState state) {
  switch (state) {
    case UiState::Connecting: return {"Connecting...", kMutedText};
    case UiState::Listening: return {"Listening", kBlue};
    case UiState::Muted: return {"Muted", kAmber};
    case UiState::Thinking: return {"Thinking", kPurple};
    case UiState::Speaking: return {"Speaking", kTeal};
    default: return {"", kMutedText};
  }
}
}

void TalkScreen::begin() {
  // Landscape. Which rotation that is depends on the version of M5GFX.
  if (M5.Display.width() < M5.Display.height()) M5.Display.setRotation(M5.Display.getRotation() ^ 1);
  M5.Display.fillScreen(kBg);
}

void TalkScreen::render(const TalkView& view) {
  if (drawn_ && view == last_) return;
  drawn_ = true;
  last_ = view;

  M5.Display.startWrite();
  M5.Display.fillScreen(kBg);
  drawHeader(view);
  switch (view.state) {
    case UiState::Unpaired:
      drawMessage("Not paired", "In Birdsong on your Mac, open", "Settings > Mobile > Pair CoreS3");
      break;
    case UiState::PairingCode:
      drawPairingCode(view.message);
      break;
    case UiState::Searching:
      drawMessage("Looking for your Mac", "Birdsong must be open on it", "and within Bluetooth range");
      break;
    default:
      drawSession(view);
      drawArrow(kUpY, true);
      drawArrow(kDownY, false);
      drawButtons(view.state);
      break;
  }
  M5.Display.endWrite();
}

TapAction TalkScreen::hitTest(int16_t x, int16_t y, UiState state) const {
  if (!isSessionState(state)) return TapAction::None;
  if (x >= kArrowX - 10 && y >= kUpY - 10 && y < kBtnY - 10) return y < kDownY - 3 ? TapAction::Up : TapAction::Down;
  if (y < kBtnY - 10 || y > kBtnY + kBtnH + 10) return TapAction::None;
  if (state == UiState::Idle || state == UiState::Error || state == UiState::Connecting) {
    if (x < kSingleX || x > kSingleX + kSingleW) return TapAction::None;
    return state == UiState::Connecting ? TapAction::HangUp : TapAction::Primary;
  }
  if (x >= kLeftX && x <= kLeftX + kHalfW) return TapAction::Primary;
  if (x >= kRightX && x <= kRightX + kHalfW) return TapAction::HangUp;
  return TapAction::None;
}

void TalkScreen::drawHeader(const TalkView& view) {
  M5.Display.setTextDatum(middle_left);
  M5.Display.setFont(&fonts::FreeSans9pt7b);
  M5.Display.setTextColor(kMutedText, kBg);
  M5.Display.drawString("Birdsong", kTextX, 22);
  M5.Display.fillCircle(296, 22, 6, view.linked ? kGreen : kRed);
  int16_t right = 280;
  if (view.battery.level >= 0) right = drawBattery(right, view.battery) - 12;
  if (!isSessionState(view.state)) return;
  char place[24];
  snprintf(place, sizeof(place), "%d of %d", view.session.position, view.session.count);
  M5.Display.setTextColor(kMutedText, kBg);
  M5.Display.setTextDatum(middle_right);
  M5.Display.drawString(place, right, 22);
}

int16_t TalkScreen::drawBattery(int16_t right, const BatteryStatus& battery) {
  const uint16_t color = battery.charging ? kGreen : (battery.level <= 20 ? kRed : kMutedText);
  char label[8];
  snprintf(label, sizeof(label), "%d%%", battery.level);
  M5.Display.setTextColor(color, kBg);
  M5.Display.setTextDatum(middle_right);
  M5.Display.drawString(label, right, 22);
  const int16_t iconRight = right - M5.Display.textWidth(label) - 5;
  const int16_t bodyX = iconRight - 18;
  M5.Display.drawRoundRect(bodyX, 17, 16, 10, 2, color);
  M5.Display.fillRect(bodyX + 16, 20, 2, 4, color);
  const int16_t fill = (12 * battery.level + 50) / 100;
  if (fill > 0) M5.Display.fillRect(bodyX + 2, 19, fill, 6, color);
  return bodyX;
}

void TalkScreen::drawMessage(const char* title, const char* line1, const char* line2) {
  M5.Display.setTextDatum(middle_center);
  M5.Display.setTextColor(kText, kBg);
  M5.Display.setFont(&fonts::FreeSansBold12pt7b);
  M5.Display.drawString(title, 160, 96);
  M5.Display.setFont(&fonts::FreeSans9pt7b);
  M5.Display.setTextColor(kMutedText, kBg);
  M5.Display.drawString(line1, 160, 134);
  M5.Display.drawString(line2, 160, 160);
}

void TalkScreen::drawPairingCode(const String& code) {
  M5.Display.setTextDatum(middle_center);
  M5.Display.setTextColor(kText, kBg);
  M5.Display.setFont(&fonts::FreeSansBold24pt7b);
  M5.Display.drawString(code.c_str(), 160, 100);
  M5.Display.setFont(&fonts::FreeSans9pt7b);
  M5.Display.setTextColor(kMutedText, kBg);
  M5.Display.drawString("Type this code on your Mac", 160, 150);
}

/** The title, and under it what the session or the call is doing. */
void TalkScreen::drawSession(const TalkView& view) {
  const String& title = view.session.title;
  // The bold font only has English letters.
  const bool plain = std::all_of(title.begin(), title.end(), [](char c) { return static_cast<uint8_t>(c) < 0x80; });
  if (plain) M5.Display.setFont(&fonts::FreeSansBold12pt7b);
  else M5.Display.setFont(&fonts::efontCN_24);
  M5.Display.setTextColor(kText, kBg);
  drawWrapped(title, kTextX, kTitleY, kTextW, 28);
  if (view.state == UiState::Error) {
    M5.Display.setFont(&fonts::FreeSans9pt7b);
    M5.Display.setTextColor(kRed, kBg);
    return drawWrapped(view.message, kTextX, kStatusY + 2, kTextW, 22);
  }
  const bool idle = view.state == UiState::Idle;
  const Status status = idle ? Status{view.session.note.c_str(), view.session.attention ? kAmber : kMutedText}
                             : callStatus(view.state);
  M5.Display.fillCircle(kTextX + 9, kStatusY, idle ? 5 : 9, status.color);
  if (idle) M5.Display.setFont(&fonts::FreeSans9pt7b);
  else M5.Display.setFont(&fonts::FreeSansBold12pt7b);
  M5.Display.setTextColor(idle ? status.color : kText, kBg);
  M5.Display.setTextDatum(middle_left);
  M5.Display.drawString(status.label, kStatusTextX, kStatusY);
}

void TalkScreen::drawArrow(int16_t y, bool up) {
  M5.Display.fillRoundRect(kArrowX, y, kArrowW, kArrowH, 12, kSurface);
  const int16_t x = kArrowX + kArrowW / 2;
  const int16_t middle = y + kArrowH / 2;
  const int16_t tip = up ? -8 : 8;
  M5.Display.fillTriangle(x, middle + tip, x - 12, middle - tip, x + 12, middle - tip, kText);
}

void TalkScreen::drawButtons(UiState state) {
  if (state == UiState::Idle) return drawButton(kSingleX, kSingleW, "Talk", kGreen);
  if (state == UiState::Error) return drawButton(kSingleX, kSingleW, "Try again", kGreen);
  if (state == UiState::Connecting) return drawButton(kSingleX, kSingleW, "Cancel", kSurface);
  if (state == UiState::Speaking) drawButton(kLeftX, kHalfW, "Interrupt", kSurface);
  else if (state == UiState::Muted) drawButton(kLeftX, kHalfW, "Unmute", kGreen);
  else drawButton(kLeftX, kHalfW, "Mute", kSurface);
  drawButton(kRightX, kHalfW, "Hang up", kRed);
}

void TalkScreen::drawButton(int16_t x, int16_t width, const char* label, uint16_t color) {
  M5.Display.fillRoundRect(x, kBtnY, width, kBtnH, 14, color);
  M5.Display.setTextDatum(middle_center);
  if (width == kSingleW) M5.Display.setFont(&fonts::FreeSansBold12pt7b);
  else M5.Display.setFont(&fonts::FreeSansBold9pt7b);
  M5.Display.setTextColor(kText, color);
  M5.Display.drawString(label, x + width / 2, kBtnY + kBtnH / 2);
}
