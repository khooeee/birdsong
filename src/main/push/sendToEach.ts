import { errorMessage } from "../../shared/errorMessage";

/**
 * Sends to each device; true for each that got it or can never get it (anything but a throttle or a server
 * error, which a retry may fix). Tokens `isDead` rejects are dropped.
 */
export function sendToEach<Device extends { token: string }, Result extends { status: number }>(
  devices: Device[],
  send: (device: Device) => Promise<Result>,
  isDead: (result: Result) => boolean,
  drop: (token: string) => Promise<void>,
): Promise<boolean[]> {
  return Promise.all(
    devices.map(async (device) => {
      try {
        const result = await send(device);
        if (isDead(result)) await drop(device.token);
        return result.status !== 429 && result.status < 500;
      } catch (error) {
        console.warn(`[push] ${errorMessage(error)}`);
        return false;
      }
    }),
  );
}
