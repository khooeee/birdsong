export interface ExecOptions {
  background?: boolean;
  root?: boolean;
  signal?: AbortSignal;
}

export interface ExecResult {
  exitCode: number;
  stdout: string;
}

export interface SandboxSocketTarget {
  url: string;
  headers: Record<string, string>;
}

/** Control-plane and command client for one sandbox provider (Agent 37 or Daytona). */
export interface SandboxClient {
  readonly label: string;
  /** Whether setup needs to install GitHub CLI (`gh`) when a GitHub token is saved. */
  readonly installsGh: boolean;
  create(repo: string, claude: string, github: string, signal?: AbortSignal): Promise<{ id: string; api?: "v0" | "v2" }>;
  /** Clear the setup-only auto-delete safeguard once setup completes. */
  keep(id: string): Promise<void>;
  /** Delete the sandbox, treating 404 as already removed. */
  remove(id: string): Promise<void>;
  /** Wait for a newly created sandbox to boot, or wake a stopped/paused/archived one. */
  wake?(id: string, signal?: AbortSignal): Promise<void>;
  /** Reset the provider's idle timer while Birdsong's bridge WebSocket stays open. */
  keepAlive?(id: string): Promise<void>;
  exec(id: string, command: string, options?: ExecOptions): Promise<ExecResult>;
  socketTarget(id: string, port: number, path: string): Promise<SandboxSocketTarget>;
}
