#include "BluetoothLink.h"
#include <Preferences.h>

namespace {
constexpr const char* kName = "Birdsong CoreS3";
// `src/shared/cores3Uuids.ts` has the same ones.
constexpr const char* kService = "6b1d0001-5f0e-4d1c-9c57-0b1d50c0e5a3";
constexpr const char* kFromMac = "6b1d0002-5f0e-4d1c-9c57-0b1d50c0e5a3";
constexpr const char* kToMac = "6b1d0003-5f0e-4d1c-9c57-0b1d50c0e5a3";
// The Mac keeps at most a second of speech (12 KB) on its way here.
constexpr size_t kInboxBytes = 24 * 1024;
constexpr uint16_t kInterval15ms = 12;    // in 1.25 ms units; the shortest macOS allows
constexpr uint16_t kTimeout4s = 400;      // in 10 ms units

// Saved once a Mac pairs. Bonds alone don't tell: other software this device ran leaves its own behind.
constexpr const char* kSettings = "cores3";
constexpr const char* kPaired = "paired";

bool loadPaired() {
  Preferences settings;
  return settings.begin(kSettings, true) && settings.getBool(kPaired, false);
}

void savePaired() {
  Preferences settings;
  if (settings.begin(kSettings, false)) settings.putBool(kPaired, true);
}
}

void BluetoothLink::begin() {
  inbox_ = xMessageBufferCreate(kInboxBytes);

  NimBLEDevice::init(kName);
  NimBLEDevice::setMTU(BLE_ATT_MTU_MAX);
  // Bonded, with a typed code (which stops impostors) and modern key exchange.
  NimBLEDevice::setSecurityAuth(true, true, true);
  NimBLEDevice::setSecurityIOCap(BLE_HS_IO_DISPLAY_ONLY);
  paired_ = loadPaired() && NimBLEDevice::getNumBonds() > 0;

  server_ = NimBLEDevice::createServer();
  server_->setCallbacks(this, false);
  server_->advertiseOnDisconnect(true);
  NimBLEService* service = server_->createService(kService);
  toMac_ = service->createCharacteristic(kToMac, NIMBLE_PROPERTY::NOTIFY);
  service
      ->createCharacteristic(kFromMac, NIMBLE_PROPERTY::WRITE | NIMBLE_PROPERTY::WRITE_NR |
                                           NIMBLE_PROPERTY::WRITE_ENC | NIMBLE_PROPERTY::WRITE_AUTHEN)
      ->setCallbacks(this);
  server_->start();

  NimBLEAdvertising* advertising = NimBLEDevice::getAdvertising();
  advertising->addServiceUUID(kService);
  // The service id fills the first packet, so the name goes in the second.
  advertising->enableScanResponse(true);
  advertising->setName(kName);
  advertising->start();
}

size_t BluetoothLink::packetSize() const {
  const uint16_t handle = handle_;
  if (handle == BLE_HS_CONN_HANDLE_NONE) return 20;
  const size_t room = server_->getPeerMTU(handle) - 3;
  return room < kMaxPacket ? room : kMaxPacket;
}

size_t BluetoothLink::receive(uint8_t* packet) {
  return xMessageBufferReceive(inbox_, packet, kMaxPacket, 0);
}

bool BluetoothLink::send(const uint8_t* packet, size_t size) {
  const uint16_t handle = handle_;
  return handle != BLE_HS_CONN_HANDLE_NONE && toMac_->notify(packet, size, handle);
}

void BluetoothLink::disconnect() {
  const uint16_t handle = handle_;
  if (handle != BLE_HS_CONN_HANDLE_NONE) server_->disconnect(handle);
}

void BluetoothLink::onConnect(NimBLEServer* server, NimBLEConnInfo& info) {
  handle_ = info.getConnHandle();
  connection_ = ++connections_;
  server->updateConnParams(info.getConnHandle(), kInterval15ms, kInterval15ms, 0, kTimeout4s);
}

void BluetoothLink::onDisconnect(NimBLEServer*, NimBLEConnInfo&, int) {
  handle_ = BLE_HS_CONN_HANDLE_NONE;
  connection_ = 0;
  pairingCode_ = -1;
}

uint32_t BluetoothLink::onPassKeyDisplay() {
  const uint32_t code = esp_random() % 1000000;
  pairingCode_ = static_cast<int32_t>(code);
  return code;
}

void BluetoothLink::onAuthenticationComplete(NimBLEConnInfo& info) {
  pairingCode_ = -1;
  if (info.isEncrypted() && info.isAuthenticated()) {
    if (!paired_) savePaired();
    paired_ = true;
  } else {
    server_->disconnect(info);
  }
}

void BluetoothLink::onWrite(NimBLECharacteristic* characteristic, NimBLEConnInfo&) {
  const NimBLEAttValue value = characteristic->getValue();
  if (value.size() > 0 && value.size() <= kMaxPacket) {
    xMessageBufferSend(inbox_, value.data(), value.size(), 0);
  }
}
