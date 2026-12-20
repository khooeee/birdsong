/**
 * `birdsong://<host>[:port]?token=…&name=…` for the phones to paste or scan. `name` is only the suggested server
 * name; older apps ignore it. It is percent-encoded with `%20` for spaces, since iOS doesn't read `+` as a space.
 */
export function pairingLink(host: string, port: number, token: string, name: string): string {
  const portPart = port === 443 ? "" : `:${port}`;
  return `birdsong://${host}${portPart}?token=${token}&name=${encodeURIComponent(name)}`;
}
