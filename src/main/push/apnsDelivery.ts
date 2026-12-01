import { getAppSettings } from "../appSettings";
import { apnsJwt } from "./apnsJwt";
import { apnsKeyStore } from "./apnsKeyStore";
import { isDeadToken } from "./isDeadToken";
import type { PushDevice } from "./PushDevice";
import type { PushDelivery } from "./PushPayload";
import { sendApnsPush } from "./sendApnsPush";
import { sendToEach } from "./sendToEach";

/** Sends to the iPhones among `devices`; null when there are none or APNs isn't set up. */
export async function apnsDelivery(devices: PushDevice[], drop: (token: string) => Promise<void>): Promise<PushDelivery | null> {
  const phones = devices.flatMap((device) => (device.platform === "apns" ? [device] : []));
  const { apnsKeyId, apnsTeamId } = getAppSettings();
  if (phones.length === 0 || !apnsKeyId || !apnsTeamId) return null;
  const pem = await apnsKeyStore.read();
  if (!pem) return null;
  return async ({ alert, sessionId, badge, kind, reminderId }) => {
    const jwt = apnsJwt(pem, apnsKeyId, apnsTeamId);
    const send = (device: (typeof phones)[number]) =>
      sendApnsPush({ ...device, alert, sessionId, badge, jwt, kind, reminderId });
    return sendToEach(phones, send, isDeadToken, drop);
  };
}
