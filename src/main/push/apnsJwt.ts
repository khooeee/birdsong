import { signJwt } from "./signJwt";

const CACHE_MS = 50 * 60 * 1000;

let cached: { identity: string; jwt: string; until: number } | null = null;

/** ES256 provider token for APNs. Reused until it is 50 minutes old. */
export function apnsJwt(pem: string, keyId: string, teamId: string, now = Date.now()): string {
  const identity = `${keyId}\n${teamId}\n${pem}`;
  if (cached && cached.identity === identity && now < cached.until) return cached.jwt;
  const claims = { iss: teamId, iat: Math.floor(now / 1000) };
  const jwt = signJwt({ alg: "ES256", kid: keyId }, claims, { key: pem, dsaEncoding: "ieee-p1363" });
  cached = { identity, jwt, until: now + CACHE_MS };
  return jwt;
}
