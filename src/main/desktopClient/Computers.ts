import { randomUUID } from "node:crypto";
import type { ConnectedComputer } from "../../shared/desktopLink/connectedComputer";
import { isRecord } from "../../shared/isRecord";
import { listenerSet } from "../../shared/listenerSet";
import type { HostAddress } from "./HostAddress";
import { parsePairingLink } from "./parsePairingLink";

interface SavedComputer {
  id: string;
  name: string;
  link: string;
}

/** Where the list is kept, as one string. It holds tokens, so main passes an encrypted file. */
type Store = { read(): Promise<string | null>; write(value: string): Promise<void>; remove(): Promise<void> };

/** The other computers this one can show, most recently added first. */
export class Computers {
  private saved: SavedComputer[] = [];
  private readonly changes = listenerSet<[ConnectedComputer[]]>();
  readonly subscribe = this.changes.subscribe;

  constructor(private readonly store: Store, private readonly ownToken: () => string) {}

  async load(): Promise<void> {
    this.saved = parseSaved(await this.store.read());
  }

  list(): ConnectedComputer[] {
    return this.saved.flatMap(({ id, name, link }) => {
      const address = parsePairingLink(link);
      return address ? [{ id, name, address: `${address.host}:${address.port}` }] : [];
    });
  }

  find(id: string): { name: string; address: HostAddress } | null {
    const computer = this.saved.find((entry) => entry.id === id);
    const address = computer && parsePairingLink(computer.link);
    return address ? { name: computer.name, address } : null;
  }

  /** Save a pairing link. A new link to a known address replaces the old one, such as after its token was rotated. */
  async add(link: string, name: string): Promise<string> {
    const address = parsePairingLink(link);
    if (!address) throw new Error("That isn't a pairing link. Copy it from Settings → Mobile or birdsong-server pair on the other computer.");
    if (address.token === this.ownToken()) throw new Error("That link is for this computer. Copy it on the other one.");
    const known = this.saved.find((entry) => {
      const saved = parsePairingLink(entry.link);
      return saved?.host === address.host && saved.port === address.port;
    });
    const computer = {
      id: known?.id ?? randomUUID(),
      name: name.trim() || known?.name || address.name || address.host,
      link: link.trim(),
    };
    await this.save([computer, ...this.saved.filter((entry) => entry !== known)]);
    return computer.id;
  }

  async rename(id: string, name: string): Promise<void> {
    const title = name.trim();
    if (!title) throw new Error("Enter a name.");
    await this.save(this.saved.map((entry) => (entry.id === id ? { ...entry, name: title } : entry)));
  }

  async remove(id: string): Promise<void> {
    await this.save(this.saved.filter((entry) => entry.id !== id));
  }

  private async save(next: SavedComputer[]): Promise<void> {
    if (next.length) await this.store.write(JSON.stringify(next));
    else await this.store.remove();
    this.saved = next;
    this.changes.notify(this.list());
  }
}

function parseSaved(text: string | null): SavedComputer[] {
  if (!text) return [];
  try {
    const saved: unknown = JSON.parse(text);
    if (!Array.isArray(saved)) return [];
    return saved.filter((entry): entry is SavedComputer =>
      isRecord(entry) && [entry.id, entry.name, entry.link].every((value) => typeof value === "string"));
  } catch {
    return [];
  }
}
