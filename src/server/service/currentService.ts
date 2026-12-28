import { launchdService } from "./launchdService";
import type { Service } from "./Service";
import { systemdService } from "./systemdService";

/** This computer's way to run the server in the background. */
export const service: Service = process.platform === "darwin" ? launchdService : systemdService;
