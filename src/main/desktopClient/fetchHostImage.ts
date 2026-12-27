import { request as requestPlain } from "node:http";
import { request as requestSecure } from "node:https";
import { isStoredImageName } from "../images/isStoredImageName";
import { MAX_IMAGE_BYTES } from "../images/maxImageBytes";
import type { HostAddress } from "./HostAddress";
import { hostSocket } from "./hostSocket";

/** A transcript image saved on the other computer. */
export function fetchHostImage(address: HostAddress, name: string): Promise<Buffer> {
  if (!isStoredImageName(name)) return Promise.reject(new Error("Not a transcript image."));
  const { host, port, secure, token } = address;
  const request = secure ? requestSecure : requestPlain;
  return new Promise((resolve, reject) => {
    request({
      host,
      port,
      path: `/images/${name}`,
      headers: { Authorization: `Bearer ${token}` },
      createConnection: hostSocket(address) as never,
    }, async (response) => {
      try {
        if (response.statusCode !== 200) throw new Error(`Could not load the image (${response.statusCode}).`);
        const chunks: Buffer[] = [];
        let size = 0;
        for await (const chunk of response as AsyncIterable<Buffer>) {
          size += chunk.length;
          if (size > MAX_IMAGE_BYTES) throw new Error("The image is too large.");
          chunks.push(chunk);
        }
        resolve(Buffer.concat(chunks));
      } catch (error) {
        response.destroy();
        reject(error);
      }
    }).on("error", reject).end();
  });
}
