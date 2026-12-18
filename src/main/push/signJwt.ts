import { sign, type SignKeyObjectInput, type SignPrivateKeyInput } from "node:crypto";

function base64url(value: string | Buffer): string {
  return Buffer.from(value).toString("base64url");
}

/** A compact JWT over `claims`, signed with SHA-256 and the key's own algorithm. */
export function signJwt(header: object, claims: object, key: string | SignKeyObjectInput | SignPrivateKeyInput): string {
  const input = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(claims))}`;
  return `${input}.${base64url(sign("sha256", Buffer.from(input), key))}`;
}
