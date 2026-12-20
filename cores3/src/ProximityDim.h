#pragma once

#include <Arduino.h>

/** Uses the CoreS3 LTR-553 proximity sensor when present; falls back to an idle timer otherwise. */
class ProximityDim {
 public:
  void begin();
  void markTouch();
  void update(bool keepAwake);
  bool isDimmed() const { return dimmed_; }

 private:
  bool readNear();
  void setDimmed(bool dimmed);

  bool hasSensor_ = false;
  bool dimmed_ = false;
  unsigned long lastSeenMs_ = 0;
  unsigned long lastPollMs_ = 0;
};
