#include <M5Unified.h>
#include "ProximityDim.h"
#include "TalkScreen.h"
#include "VoiceAudio.h"
#include "VoiceLink.h"
#include "clearOldWifiSettings.h"

namespace {
// Often enough to keep speech coming: the Mac sends a second ahead of this.
constexpr uint32_t kConsumedReportSamples = 2400;
constexpr unsigned long kBatteryPollMs = 5000;

ProximityDim gProximity;
TalkScreen gScreen;
VoiceAudio gAudio;
VoiceLink gLink;

UiState gState = UiState::Unpaired;
ShownSession gSession;
BatteryStatus gBattery;
unsigned long gBatteryCheckedMs = 0;
/** The pairing code, or why the call failed. */
String gMessage;
String gActivity = "idle";
bool gCallOpen = false;
bool gMicMuted = false;
bool gSpeaking = false;
uint32_t gCountedFrom = 0;
uint32_t gReported = 0;

bool inCall() {
  return gCallOpen || gState == UiState::Connecting;
}

void syncCallUi() {
  if (!gCallOpen) return;
  if (gSpeaking) {
    gState = UiState::Speaking;
  } else if (gActivity == "thinking") {
    gState = UiState::Thinking;
  } else if (gMicMuted) {
    gState = UiState::Muted;
  } else {
    gState = UiState::Listening;
  }
}

/** Shows pairing and connection progress between calls. */
void syncLinkUi() {
  if (inCall()) return;
  if (gLink.isReady()) {
    if (gState == UiState::Idle || gState == UiState::Error) return;
    gState = UiState::Idle;
    gMessage = "";
    return;
  }
  const int32_t code = gLink.pairingCode();
  if (code >= 0) {
    char text[8];
    snprintf(text, sizeof(text), "%03ld %03ld", static_cast<long>(code / 1000), static_cast<long>(code % 1000));
    gState = UiState::PairingCode;
    gMessage = text;
  } else {
    gState = gLink.isPaired() ? UiState::Searching : UiState::Unpaired;
    gMessage = "";
  }
}

void resumeMicIfAllowed() {
  if (!gCallOpen || gSpeaking || gMicMuted) return;
  gAudio.startMic();
}

void finishSpeaking() {
  gAudio.stopSpeaker();
  gSpeaking = false;
  syncCallUi();
  resumeMicIfAllowed();
}

void endCall(UiState nextState, const String& message) {
  gAudio.stopAll();
  gCallOpen = false;
  gSpeaking = false;
  gMicMuted = false;
  gActivity = "idle";
  gState = nextState;
  gMessage = message;
}

void hangUp() {
  gLink.sendHangUp();
  endCall(UiState::Idle, "");
}

void setMuted(bool muted) {
  gMicMuted = muted;
  gLink.sendMicPaused(muted);
  if (muted) {
    if (gAudio.isMicActive()) gAudio.stopAll();
  } else {
    resumeMicIfAllowed();
  }
  syncCallUi();
}

void interruptSpeech() {
  gLink.sendInterrupt();
  finishSpeaking();
  if (gMicMuted) setMuted(false);
}

void startCall() {
  if (!gLink.isReady()) return;
  gActivity = "idle";
  gState = UiState::Connecting;
  gMessage = "";
  gLink.sendCall();
}

/** Up or Down. A call goes along: it closes here, and the Mac opens it again on the new session, still muted if it was. */
void stepSession(int by) {
  if (!gLink.isReady()) return;
  const bool calling = inCall();
  const bool muted = gMicMuted;
  endCall(calling ? UiState::Connecting : UiState::Idle, "");
  gMicMuted = muted;
  gLink.sendStep(by, calling);
}

void handlePlayEvent(const String& event) {
  // Speech for a call that already ended here.
  if (!gCallOpen) return;
  if (event == "start") {
    gSpeaking = true;
    gAudio.startSpeaker();
    syncCallUi();
  } else if (event == "end") {
    gAudio.finishSpeech();
  } else if (event == "stop" && gSpeaking) {
    finishSpeaking();
  }
}

VoiceLinkCallbacks linkCallbacks() {
  VoiceLinkCallbacks callbacks;
  callbacks.onSession = [](const ShownSession& session) { gSession = session; };
  callbacks.onOpen = []() {
    // Hung up before the call opened.
    if (gState != UiState::Connecting) return;
    gCallOpen = true;
    if (gMicMuted) gLink.sendMicPaused(true);
    syncCallUi();
    resumeMicIfAllowed();
  };
  callbacks.onActivity = [](const String& activity) {
    gActivity = activity;
    syncCallUi();
  };
  callbacks.onPauseMic = []() {
    if (gCallOpen) setMuted(true);
  };
  callbacks.onPlayEvent = handlePlayEvent;
  callbacks.onAudio = [](const int16_t* samples, size_t count) { gAudio.playSpeech(samples, count); };
  callbacks.onEnded = []() {
    if (inCall()) endCall(UiState::Idle, "");
  };
  callbacks.onError = [](const String& message) {
    if (inCall()) endCall(UiState::Error, message);
  };
  callbacks.onLost = []() { endCall(UiState::Searching, ""); };
  return callbacks;
}

void handleTap(TapAction action) {
  if (action == TapAction::None) return;
  if (action == TapAction::Up || action == TapAction::Down) return stepSession(action == TapAction::Up ? -1 : 1);
  switch (gState) {
    case UiState::Idle:
    case UiState::Error:
      startCall();
      break;
    case UiState::Connecting:
      hangUp();
      break;
    case UiState::Listening:
    case UiState::Muted:
    case UiState::Thinking:
      if (action == TapAction::HangUp) hangUp();
      else setMuted(!gMicMuted);
      break;
    case UiState::Speaking:
      if (action == TapAction::HangUp) hangUp();
      else interruptSpeech();
      break;
    default:
      break;
  }
}

void pollTouch() {
  if (M5.Touch.getCount() == 0) return;
  const auto detail = M5.Touch.getDetail(0);
  if (!detail.wasPressed()) return;
  const bool wasDimmed = gProximity.isDimmed();
  gProximity.markTouch();
  if (!wasDimmed) handleTap(gScreen.hitTest(detail.x, detail.y, gState));
}

void pollAudio() {
  if (gSpeaking) {
    gAudio.pollSpeaker();
    if (!gAudio.isSpeakerBusy()) finishSpeaking();
  } else if (gCallOpen && !gMicMuted) {
    gAudio.pollMic([](const int16_t* samples, size_t count) { gLink.sendAudio(samples, count); });
  }
}

/** Tells the Mac how much speech is done with, counted from when it connected, so it sends more. */
void reportConsumed() {
  const uint32_t consumed = gAudio.consumedSamples();
  if (!gLink.isReady()) {
    gCountedFrom = gReported = consumed;
    return;
  }
  const uint32_t unreported = consumed - gReported;
  if (unreported == 0 || (gSpeaking && unreported < kConsumedReportSamples)) return;
  gReported = consumed;
  gLink.sendConsumed(consumed - gCountedFrom);
}
void pollBattery(bool force = false) {
  const unsigned long now = millis();
  if (!force && now - gBatteryCheckedMs < kBatteryPollMs) return;
  gBatteryCheckedMs = now;
  if (M5.Power.getType() != m5::Power_Class::pmic_t::pmic_axp2101 || !M5.Power.Axp2101.getBatState()) {
    gBattery.level = -1;
    gBattery.charging = false;
    return;
  }
  const int32_t level = M5.Power.getBatteryLevel();
  if (level < 0 || level > 100) {
    gBattery.level = -1;
    gBattery.charging = false;
    return;
  }
  gBattery.level = static_cast<int>(level);
  gBattery.charging = M5.Power.isCharging() == m5::Power_Class::is_charging_t::is_charging;
}
}

void setup() {
  Serial.begin(115200);
  M5.begin(M5.config());
  clearOldWifiSettings();

  gScreen.begin();
  gProximity.begin();
  gAudio.begin();
  gLink.begin(linkCallbacks());
  pollBattery(true);
}

void loop() {
  M5.update();
  gLink.loop();
  syncLinkUi();
  pollTouch();
  pollAudio();
  reportConsumed();
  pollBattery();

  gProximity.update(inCall() || gState == UiState::PairingCode);
  gScreen.render({gState, gSession, gMessage, gLink.isReady(), gBattery});
  delay(2);
}
