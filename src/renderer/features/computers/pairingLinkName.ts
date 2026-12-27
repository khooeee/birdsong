/** The computer's name in a pairing link, to suggest while the name field is empty. Main checks the link itself. */
export function pairingLinkName(link: string): string {
  try {
    return new URL(link.trim().replace(/^birdsong:/i, "https:")).searchParams.get("name")?.trim() ?? "";
  } catch {
    return "";
  }
}
