import { createHash, X509Certificate } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { DAY_MS } from "../../shared/timeUnits";
import { lanCertificatePath } from "../storage/userDataPaths";

interface SavedCertificate {
  key: string;
  cert: string;
}

const LIFETIME_MS = 3650 * DAY_MS;

/**
 * The certificate Birdsong serves on the local network, where no public authority can vouch for this computer. The
 * phones trust it by the fingerprint in the pairing link, so it is made once and kept: a new one unpairs them.
 */
export async function lanCertificate(): Promise<SavedCertificate & { sha256: string }> {
  const saved = (await readSaved()) ?? (await create());
  const sha256 = createHash("sha256").update(new X509Certificate(saved.cert).raw).digest("base64url");
  return { ...saved, sha256 };
}

async function readSaved(): Promise<SavedCertificate | null> {
  try {
    const { key, cert } = JSON.parse(await readFile(lanCertificatePath(), "utf8")) as Partial<SavedCertificate>;
    if (!key || !cert || new X509Certificate(cert).validToDate.getTime() < Date.now()) return null;
    return { key, cert };
  } catch {
    return null; // Missing or unreadable: make a new one.
  }
}

async function create(): Promise<SavedCertificate> {
  // Loaded only here: it is needed once per computer.
  const { generate } = await import("selfsigned");
  const pems = await generate([{ name: "commonName", value: "Birdsong" }], {
    keyType: "ec",
    algorithm: "sha256",
    // A day of slack for a phone whose clock is behind.
    notBeforeDate: new Date(Date.now() - DAY_MS),
    notAfterDate: new Date(Date.now() + LIFETIME_MS),
  });
  const saved = { key: pems.private, cert: pems.cert };
  const file = lanCertificatePath();
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(saved, null, 2)}\n`, { mode: 0o600 });
  return saved;
}
