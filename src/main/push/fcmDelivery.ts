import { errorMessage } from "../../shared/errorMessage";
import { fcmAccessToken } from "./fcmAccessToken";
import { fcmKeyStore } from "./fcmKeyStore";
import { isDeadFcmToken } from "./isDeadFcmToken";
import type { PushDevice } from "./PushDevice";
import type { PushDelivery } from "./PushPayload";
import { sendFcmPush } from "./sendFcmPush";
import { sendToEach } from "./sendToEach";

/** Sends to the Android devices among `devices`; null when there are none or no FCM key is saved. */
export async function fcmDelivery(devices: PushDevice[], drop: (token: string) => Promise<void>): Promise<PushDelivery | null> {
  const tablets = devices.filter((device) => device.platform === "fcm");
  if (tablets.length === 0) return null;
  const account = await fcmKeyStore.read();
  if (!account) return null;
  return async ({ alert, sessionId, unreadIds, kind, reminderId }) => {
    let accessToken: string;
    try {
      accessToken = await fcmAccessToken(account);
    } catch (error) {
      console.warn(`[push] ${errorMessage(error)}`);
      return tablets.map(() => false);
    }
    const send = ({ token }: PushDevice) =>
      sendFcmPush({ token, projectId: account.projectId, accessToken, alert, sessionId, unreadIds, kind, reminderId });
    return sendToEach(tablets, send, isDeadFcmToken, drop);
  };
}
