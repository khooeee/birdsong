#include <M5Unified.h>
#include <WiFi.h>
#include "BirdsongClient.h"
#include "Config.h"
#include "ProximityDim.h"
#include "SerialSetup.h"
#include "TalkScreen.h"
#include "VoiceAudio.h"
#include "VoiceSocket.h"

namespace {
BirdsongConfig gConfig;
SerialSetup gSerialSetup;
ProximityDim gProximity;
TalkScreen gScreen;
VoiceAudio gAudio;
VoiceSocket gSocket;

UiState gState = UiState::NeedsSetup;
String gSubtitle;
String gActivity = "idle";
bool gCallOpen = false;
bool gMicMuted = false;
bool gSpeaking = false;
bool gSpeakerReportedActive = false;
int gCurrentPlayId = -1;
unsigned long gLastWifiAttemptMs = 0;

void setSpeakerActive(bool active) {
  if (gSpeakerReportedActive == active) return;
  gSpeakerReportedActive = active;
  gSocket.sendSpeakerActive(active);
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

void resumeMicIfAllowed() {
  if (!gCallOpen || gSpeaking || gMicMuted) return;
  gAudio.startMic();
}

void finishSpeakerPlayback() {
  gAudio.stopSpeaker();
  gSpeaking = false;
  setSpeakerActive(false);
  gCurrentPlayId = -1;
  syncCallUi();
  resumeMicIfAllowed();
}

void endCall(UiState nextState, const String& message) {
  gSocket.stop();
  gAudio.stopAll();
  gCallOpen = false;
  gSpeaking = false;
  gSpeakerReportedActive = false;
  gMicMuted = false;
  gActivity = "idle";
  gCurrentPlayId = -1;
  gState = nextState;
  gSubtitle = message;
}

void hangUp() {
  if (gSocket.isConnected()) gSocket.sendStop();
  endCall(UiState::Idle, "Home");
}

void toggleMute() {
  gMicMuted = !gMicMuted;
  gSocket.sendMicPaused(gMicMuted);
  if (gMicMuted) {
    if (gAudio.isMicActive()) gAudio.stopAll();
  } else {
    resumeMicIfAllowed();
  }
  syncCallUi();
}

void interruptSpeech() {
  finishSpeakerPlayback();
  if (gMicMuted) {
    gMicMuted = false;
    gSocket.sendMicPaused(false);
  }
  resumeMicIfAllowed();
}

void connectWifi() {
  if (!gConfig.hasWifi()) return;
  WiFi.mode(WIFI_STA);
  WiFi.begin(gConfig.ssid.c_str(), gConfig.password.c_str());
  gLastWifiAttemptMs = millis();
  gState = UiState::WifiConnecting;
  gSubtitle = gConfig.ssid;
}

void startCall() {
  if (!gConfig.isComplete()) {
    gState = UiState::NeedsSetup;
    return;
  }
  if (WiFi.status() != WL_CONNECTED) {
    connectWifi();
    return;
  }

  gState = UiState::Connecting;
  gSubtitle = "Home";
  gScreen.render(gState, gSubtitle, true);

  const HomeSessionInfo home = fetchHomeSession(gConfig);
  if (!home.ok()) {
    endCall(UiState::Error, home.error);
    return;
  }

  gMicMuted = false;
  gSpeaking = false;
  gSpeakerReportedActive = false;
  gActivity = "idle";
  gCallOpen = false;

  VoiceSocketCallbacks cb;
  cb.onOpen = []() {
    gCallOpen = true;
    gSubtitle = "Home";
    syncCallUi();
    resumeMicIfAllowed();
  };
  cb.onActivity = [](const String& activity) {
    gActivity = activity;
    syncCallUi();
  };
  cb.onPauseMic = []() {
    gMicMuted = true;
    if (gAudio.isMicActive()) gAudio.stopAll();
    gSocket.sendMicPaused(true);
    syncCallUi();
  };
  cb.onPlayEvent = [](const String& event, int id) {
    if (event == "start") {
      gCurrentPlayId = id;
      gSpeaking = true;
      gAudio.startSpeaker();
      setSpeakerActive(true);
      syncCallUi();
    } else if (event == "end") {
      gAudio.finishSpeakerStream();
    } else if (event == "stop") {
      finishSpeakerPlayback();
    }
  };
  cb.onAudio = [](const uint8_t* data, size_t len) {
    if (!gSpeaking) return;
    gAudio.enqueueSpeakerPcm(data, len);
  };
  cb.onEnded = [](const String& reason) {
    if (reason.length() > 0 && reason != "Disconnected") {
      endCall(UiState::Idle, reason);
    } else {
      endCall(UiState::Idle, "Home");
    }
  };
  cb.onError = [](const String& message) {
    endCall(UiState::Error, message);
  };

  gSocket.begin(gConfig, home.id, std::move(cb));
}

void handleTap(TapAction action) {
  if (action == TapAction::None) return;
  switch (gState) {
    case UiState::Idle:
    case UiState::Error:
      if (action == TapAction::Primary) startCall();
      break;
    case UiState::Connecting:
      if (action == TapAction::HangUp) hangUp();
      break;
    case UiState::Listening:
    case UiState::Muted:
    case UiState::Thinking:
      if (action == TapAction::Primary) toggleMute();
      else if (action == TapAction::HangUp) hangUp();
      break;
    case UiState::Speaking:
      if (action == TapAction::Primary) interruptSpeech();
      else if (action == TapAction::HangUp) hangUp();
      break;
    default:
      break;
  }
}
}

void setup() {
  Serial.begin(115200);
  auto cfg = M5.config();
  M5.begin(cfg);

  gScreen.begin();
  gProximity.begin();
  gAudio.begin();
  gConfig = loadConfig();

  if (!gConfig.isComplete()) {
    gState = UiState::NeedsSetup;
    gSubtitle = "";
  } else {
    connectWifi();
  }
}

void loop() {
  M5.update();

  if (gSerialSetup.poll(gConfig)) {
    endCall(UiState::Idle, "");
    WiFi.disconnect(true);
    if (!gConfig.isComplete()) {
      gState = UiState::NeedsSetup;
      gSubtitle = "";
    } else {
      connectWifi();
    }
  }

  const bool wifiOk = WiFi.status() == WL_CONNECTED;
  if (gConfig.isComplete()) {
    if (!wifiOk && gState != UiState::WifiConnecting) {
      if (gCallOpen || gState == UiState::Connecting) endCall(UiState::WifiConnecting, gConfig.ssid);
      if (millis() - gLastWifiAttemptMs > 8000) connectWifi();
    } else if (wifiOk && gState == UiState::WifiConnecting) {
      gState = UiState::Idle;
      gSubtitle = "Home";
    }
  }

  if (M5.Touch.getCount() > 0) {
    const auto detail = M5.Touch.getDetail(0);
    if (detail.wasPressed()) {
      const bool wasDimmed = gProximity.isDimmed();
      gProximity.markTouch();
      if (!wasDimmed) {
        handleTap(gScreen.hitTest(detail.x, detail.y, gState));
      }
    }
  }

  gSocket.loop();

  if (gCallOpen && gSpeaking) {
    gAudio.pollSpeaker([](uint32_t totalFrames) {
      gSocket.sendPlayed(gCurrentPlayId, totalFrames);
    });
    if (!gAudio.isSpeakerBusy()) {
      finishSpeakerPlayback();
    }
  } else if (gCallOpen && !gMicMuted) {
    gAudio.pollMic([](const uint8_t* data, size_t len) {
      gSocket.sendAudio(data, len);
    });
  }

  gProximity.update(gCallOpen || gState == UiState::Connecting);
  gScreen.render(gState, gSubtitle, wifiOk);
  delay(2);
}
