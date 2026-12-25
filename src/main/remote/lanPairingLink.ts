import { computerName } from "./computerName";
import { lanAddress } from "./lanAddress";
import { lanHostName } from "./lanHostName";
import { pairingLink } from "./pairingLink";

/**
 * The pairing link for the local network. `cert` is the fingerprint of the only certificate the phones accept, and
 * what marks the link as local. `ip` is a backup for Android, which can't look up `.local` names while a VPN is on.
 */
export async function lanPairingLink(port: number, token: string, certificateSha256: string): Promise<string> {
  const link = pairingLink(await lanHostName(), port, token, `${await computerName()} (local)`);
  const ip = lanAddress();
  return `${link}&cert=${certificateSha256}${ip ? `&ip=${ip}` : ""}`;
}
