#include "ProximityDim.h"
#include <M5Unified.h>

namespace {
constexpr uint8_t kLtr553Addr = 0x23;
constexpr uint8_t kRegPsContr = 0x81;
constexpr uint8_t kRegPartId = 0x86;
constexpr uint8_t kRegPsData0 = 0x8D;
constexpr uint16_t kNearThreshold = 120;
constexpr unsigned long kPollIntervalMs = 400;
constexpr unsigned long kDimDelayMs = 45000;
constexpr uint8_t kBrightLevel = 160;
constexpr uint8_t kDimLevel = 16;
}

void ProximityDim::begin() {
  lastSeenMs_ = millis();
  uint8_t partId = 0;
  if (M5.In_I2C.readRegister(kLtr553Addr, kRegPartId, &partId, 1, 100000) && partId == 0x92) {
    const uint8_t active = 0x03;
    hasSensor_ = M5.In_I2C.writeRegister8(kLtr553Addr, kRegPsContr, active, 100000);
  }
  M5.Display.setBrightness(kBrightLevel);
}

void ProximityDim::markTouch() {
  lastSeenMs_ = millis();
  setDimmed(false);
}

void ProximityDim::update(bool keepAwake) {
  const unsigned long now = millis();
  if (keepAwake) {
    lastSeenMs_ = now;
    setDimmed(false);
    return;
  }
  if (hasSensor_ && now - lastPollMs_ >= kPollIntervalMs) {
    lastPollMs_ = now;
    if (readNear()) {
      lastSeenMs_ = now;
      setDimmed(false);
      return;
    }
  }
  if (!dimmed_ && now - lastSeenMs_ >= kDimDelayMs) {
    setDimmed(true);
  }
}

bool ProximityDim::readNear() {
  uint8_t buf[2] = {0, 0};
  if (!M5.In_I2C.readRegister(kLtr553Addr, kRegPsData0, buf, 2, 100000)) return false;
  const uint16_t distance = static_cast<uint16_t>(((buf[1] & 0x07) << 8) | buf[0]);
  return distance >= kNearThreshold;
}

void ProximityDim::setDimmed(bool dimmed) {
  if (dimmed_ == dimmed) return;
  dimmed_ = dimmed;
  M5.Display.setBrightness(dimmed ? kDimLevel : kBrightLevel);
}
