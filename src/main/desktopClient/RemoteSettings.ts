import type { AppSettings } from "../../shared/appSettings";

/** Settings about this computer's screen, keyboard and speakers rather than the other one's sessions. */
const LOCAL = [
  "keybindings", "soundEnabled", "railWidth", "explorerWidth", "editorWordWrap", "rightRailWidth",
] as const satisfies readonly (keyof AppSettings)[];

/** Kept by the window itself, so changing them doesn't change this computer's own window. */
const WINDOW = ["railMode", "zenMode"] as const satisfies readonly (keyof AppSettings)[];

type LocalSettings = {
  get(): AppSettings;
  update(patch: Partial<AppSettings>): Promise<AppSettings>;
};

type HostSettings = {
  read(): Promise<AppSettings>;
  update(patch: Partial<AppSettings>): Promise<AppSettings>;
};

/** Settings as a remote window sees them: the other computer's, except for how this window looks and sounds. */
export class RemoteSettings {
  private theirs: AppSettings | null = null;
  private window: Pick<AppSettings, (typeof WINDOW)[number]>;

  constructor(private readonly local: LocalSettings, private readonly host: HostSettings) {
    this.window = { railMode: "sessions", zenMode: local.get().zenMode };
  }

  get railMode() {
    return this.window.railMode;
  }

  async read(): Promise<AppSettings> {
    return this.receive(await this.host.read());
  }

  /** The other computer's settings changed. */
  receive(theirs: AppSettings): AppSettings {
    this.theirs = theirs;
    return this.merge(theirs);
  }

  /** Merged again after this computer's settings changed; null before the first read. */
  current(): AppSettings | null {
    return this.theirs && this.merge(this.theirs);
  }

  async update(patch: Partial<AppSettings>): Promise<AppSettings> {
    this.window = { ...this.window, ...pick(patch, WINDOW) };
    const local = pick(patch, LOCAL);
    if (Object.keys(local).length) await this.local.update(local);
    const rest = omit(patch, [...LOCAL, ...WINDOW]);
    if (Object.keys(rest).length || !this.theirs) this.theirs = await this.host.update(rest);
    return this.merge(this.theirs);
  }

  private merge(theirs: AppSettings): AppSettings {
    return { ...theirs, ...pick(this.local.get(), LOCAL), ...this.window };
  }
}

function pick<K extends keyof AppSettings>(settings: Partial<AppSettings>, keys: readonly K[]): Pick<AppSettings, K> {
  return Object.fromEntries(keys.filter((key) => key in settings).map((key) => [key, settings[key]])) as Pick<AppSettings, K>;
}

function omit(settings: Partial<AppSettings>, keys: readonly (keyof AppSettings)[]): Partial<AppSettings> {
  return Object.fromEntries(Object.entries(settings).filter(([key]) => !keys.includes(key as keyof AppSettings)));
}
