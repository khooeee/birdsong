/** Bluetooth service and characteristics of the CoreS3; `cores3/src/BluetoothLink.cpp` has the same ones. */
export const cores3Uuids = {
  service: "6b1d0001-5f0e-4d1c-9c57-0b1d50c0e5a3",
  /** Mac → CoreS3. Writing needs a paired, encrypted link. */
  toDevice: "6b1d0002-5f0e-4d1c-9c57-0b1d50c0e5a3",
  /** CoreS3 → Mac, as notifications. */
  fromDevice: "6b1d0003-5f0e-4d1c-9c57-0b1d50c0e5a3",
};
