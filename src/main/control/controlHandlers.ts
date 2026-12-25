import type { IncomingMessage, ServerResponse } from "node:http";
import type { Duplex } from "node:stream";
import { errorMessage } from "../../shared/errorMessage";
import type { ServerContext } from "./handleServerRequest";
import { sendJson } from "./sendJson";

export interface ControlHandlers {
  request: (req: IncomingMessage, res: ServerResponse) => void;
  upgrade: (req: IncomingMessage, socket: Duplex, head: Buffer) => void;
}

/** What the localhost and local network servers both answer with. `context` is read per request, as tokens rotate. */
export async function controlHandlers(context: () => ServerContext): Promise<ControlHandlers> {
  const { handleServerRequest } = await import("./handleServerRequest");
  const { handleVoiceUpgrade } = await import("./voiceUpgradeRoute");
  return {
    request: (req, res) => {
      // A throw before any route answers (e.g. a malformed %-escape) must not leave the socket hanging.
      void handleServerRequest(req, res, context()).catch((error) => {
        if (res.headersSent) res.end();
        else sendJson(res, 400, { error: errorMessage(error) });
      });
    },
    upgrade: (req, socket, head) => handleVoiceUpgrade(req, socket, head, context()),
  };
}
