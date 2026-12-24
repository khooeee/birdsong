#pragma once

#include <Arduino.h>
#include <NimBLEDevice.h>
#include <freertos/message_buffer.h>

/**
 * The encrypted Bluetooth connection to one Mac, as whole packets. A Mac must be paired, by typing the
 * code on this screen, before anything it writes gets here. NimBLE calls back on its own task, so the
 * callbacks only record what happened and queue packets for `loop()`.
 */
class BluetoothLink : private NimBLEServerCallbacks, private NimBLECharacteristicCallbacks {
 public:
  /** The largest packet Bluetooth allows. */
  static constexpr size_t kMaxPacket = 512;

  void begin();
  /** Some Mac was paired before. */
  bool isPaired() const { return paired_; }
  /** Changes with every connection; 0 while there is none. */
  uint32_t connection() const { return connection_; }
  /** The code to show while pairing, or -1. */
  int32_t pairingCode() const { return pairingCode_; }
  /** The largest packet this connection takes. */
  size_t packetSize() const;

  /** Copies the next packet into `packet` (of `kMaxPacket` bytes); returns its size, or 0 when there is none. */
  size_t receive(uint8_t* packet);
  /** False when Bluetooth is busy: try again later. */
  bool send(const uint8_t* packet, size_t size);
  void disconnect();

 private:
  void onConnect(NimBLEServer* server, NimBLEConnInfo& info) override;
  void onDisconnect(NimBLEServer* server, NimBLEConnInfo& info, int reason) override;
  uint32_t onPassKeyDisplay() override;
  void onAuthenticationComplete(NimBLEConnInfo& info) override;
  void onWrite(NimBLECharacteristic* characteristic, NimBLEConnInfo& info) override;

  NimBLEServer* server_ = nullptr;
  NimBLECharacteristic* toMac_ = nullptr;
  MessageBufferHandle_t inbox_ = nullptr;
  volatile uint16_t handle_ = BLE_HS_CONN_HANDLE_NONE;
  volatile uint32_t connection_ = 0;
  volatile int32_t pairingCode_ = -1;
  volatile bool paired_ = false;
  uint32_t connections_ = 0;
};
