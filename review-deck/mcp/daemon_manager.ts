import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import WebSocket from 'ws';

export interface DaemonHandshake {
  port: number;
  token: string;
  pid: number;
}

export interface DaemonConnection {
  port: number;
  token: string;
  pid: number;
  wsUrl: string;
  previewUrl: string;
  draftPath?: string;
  resourceRoot?: string;
}

export interface PreviewStateResponse {
  type: 'state';
  loaded: boolean;
  draft_path: string;
  resource_root: string;
  duration_ns: number;
  fps: number;
  width: number;
  height: number;
  state: string;
  pts_ns: number;
  volume: number;
  muted: boolean;
  error: string | null;
}

export interface ReviewNotesResponse {
  type: 'review_notes';
  draft_path: string;
  resource_root: string;
  notes: Array<Record<string, unknown>>;
}

const DEFAULT_IDLE_TIMEOUT_SEC = 20;
const HANDSHAKE_TIMEOUT_MS = 15_000;
const WS_COMMAND_TIMEOUT_MS = 8_000;

export function resolveYacutBinary(): string {
  const envBin = process.env.YACUT_BIN?.trim();
  if (envBin && fs.existsSync(envBin)) {
    return envBin;
  }

  const repoRoot = 'e:\\work\\yacut-cli';
  const candidates = [
    path.join(repoRoot, 'build', 'host', 'apps', 'yacut_cli', 'yacut.exe'),
    path.join(repoRoot, 'build', 'windows-msvc', 'apps', 'yacut_cli', 'yacut.exe'),
    path.join(repoRoot, 'build', 'windows-msvc', 'apps', 'yacut_cli', 'Release', 'yacut.exe'),
    path.join(repoRoot, 'build', 'dist', 'bin', 'yacut.exe'),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return envBin || 'yacut';
}

export class DaemonManager {
  private child: ChildProcessWithoutNullStreams | null = null;
  private handshake: DaemonHandshake | null = null;
  private startPromise: Promise<DaemonConnection> | null = null;
  private preferredPort: number | null = null;
  private lastDraftPath: string | undefined;
  private lastResourceRoot: string | undefined;
  private cleanupRegistered = false;
  private shuttingDown = false;

  constructor() {
    this.registerCleanupHooks();
  }

  private registerCleanupHooks(): void {
    if (this.cleanupRegistered) return;
    this.cleanupRegistered = true;

    const terminateSync = () => {
      this.killChildImmediate();
    };

    process.on('exit', terminateSync);

    const handleSignal = () => {
      this.killChildImmediate();
      process.exit(0);
    };

    process.on('SIGINT', handleSignal);
    process.on('SIGTERM', handleSignal);

    // When the MCP client closes stdio, clean up the child daemon too.
    process.stdin.on('end', () => {
      this.killChildImmediate();
    });
    process.stdin.on('close', () => {
      this.killChildImmediate();
    });
  }

  private killChildImmediate(): void {
    const proc = this.child;
    this.child = null;
    this.handshake = null;
    this.startPromise = null;

    if (!proc) return;
    try {
      if (!proc.stdin.destroyed) {
        proc.stdin.end();
      }
    } catch {
      // Ignore.
    }
    if (proc.exitCode === null && !proc.killed) {
      try {
        proc.kill('SIGTERM');
      } catch {
        try {
          proc.kill();
        } catch {
          // Ignore.
        }
      }
    }
  }

  public getCurrentConnection(): DaemonConnection | null {
    if (!this.child || this.child.exitCode !== null || !this.handshake) {
      return null;
    }
    return this.buildConnection(this.handshake);
  }

  private buildConnection(hs: DaemonHandshake): DaemonConnection {
    const encodedToken = encodeURIComponent(hs.token);
    return {
      port: hs.port,
      token: hs.token,
      pid: hs.pid,
      wsUrl: `ws://127.0.0.1:${hs.port}/ws?token=${encodedToken}`,
      previewUrl: `http://127.0.0.1:${hs.port}/?token=${encodedToken}`,
      draftPath: this.lastDraftPath,
      resourceRoot: this.lastResourceRoot,
    };
  }

  public async ensureRunning(): Promise<DaemonConnection> {
    const existing = this.getCurrentConnection();
    if (existing) {
      return existing;
    }
    if (this.startPromise) {
      return this.startPromise;
    }

    this.startPromise = this.spawnDaemonWithFallback().finally(() => {
      this.startPromise = null;
    });
    return this.startPromise;
  }

  private async spawnDaemonWithFallback(): Promise<DaemonConnection> {
    if (this.preferredPort !== null) {
      try {
        return await this.spawnDaemon(this.preferredPort);
      } catch {
        // Preferred port may be in use; fall back to an ephemeral port.
        this.preferredPort = null;
      }
    }
    const conn = await this.spawnDaemon(0);
    this.preferredPort = conn.port;
    return conn;
  }

  private spawnDaemon(bindPort: number): Promise<DaemonConnection> {
    return new Promise<DaemonConnection>((resolve, reject) => {
      this.shuttingDown = false;
      const bin = resolveYacutBinary();
      const args = [
        'preview-server',
        '--parent-stdin-eof',
        '--idle-timeout-sec',
        String(DEFAULT_IDLE_TIMEOUT_SEC),
      ];
      if (bindPort > 0) {
        args.push('--port', String(bindPort));
      }
      const staticHtml = process.env.YACUT_PREVIEW_HTML?.trim() || path.join(__dirname, 'preview.html');
      if (fs.existsSync(staticHtml)) {
        args.push('--static-html', staticHtml);
      }

      let proc: ChildProcessWithoutNullStreams;
      try {
        proc = spawn(bin, args, {
          stdio: ['pipe', 'pipe', 'pipe'],
          windowsHide: true,
        });
      } catch (err) {
        reject(new Error(`Failed to spawn "${bin}": ${err instanceof Error ? err.message : String(err)}`));
        return;
      }

      this.child = proc;
      let settled = false;
      let stderrTail = '';

      const timeout = setTimeout(() => {
        if (settled) return;
        settled = true;
        this.killChildImmediate();
        reject(new Error(`Timed out waiting for yacut preview-server handshake (${HANDSHAKE_TIMEOUT_MS}ms). ${stderrTail}`.trim()));
      }, HANDSHAKE_TIMEOUT_MS);

      const rl = readline.createInterface({ input: proc.stdout });

      rl.on('line', (line: string) => {
        const trimmed = line.trim();
        if (!trimmed || settled) return;
        try {
          const parsed = JSON.parse(trimmed) as Partial<DaemonHandshake>;
          if (
            typeof parsed.port === 'number' &&
            parsed.port > 0 &&
            typeof parsed.token === 'string' &&
            parsed.token.length > 0
          ) {
            settled = true;
            clearTimeout(timeout);
            rl.close();
            this.handshake = {
              port: parsed.port,
              token: parsed.token,
              pid: typeof parsed.pid === 'number' ? parsed.pid : (proc.pid ?? 0),
            };
            resolve(this.buildConnection(this.handshake));
          }
        } catch {
          // Ignore non-JSON startup lines if any.
        }
      });

      proc.stderr.on('data', (chunk: Buffer) => {
        const text = chunk.toString('utf8');
        stderrTail = (stderrTail + text).slice(-1000);
        process.stderr.write(`[yacut-preview] ${text}`);
      });

      proc.on('error', (err: Error) => {
        if (!settled) {
          settled = true;
          clearTimeout(timeout);
          rl.close();
          if (this.child === proc) {
            this.child = null;
            this.handshake = null;
          }
          reject(new Error(`Failed to start yacut preview-server ("${bin}"): ${err.message}`));
        }
      });

      proc.on('exit', (code, signal) => {
        if (this.child === proc) {
          this.child = null;
          this.handshake = null;
        }
        if (!settled) {
          settled = true;
          clearTimeout(timeout);
          rl.close();
          reject(
            new Error(
              `yacut preview-server exited before handshake (code=${code}, signal=${signal}). ${stderrTail}`.trim(),
            ),
          );
        }
      });
    });
  }

  public async loadDraft(
    draftPath: string,
    resourceRoot?: string,
  ): Promise<{ connection: DaemonConnection; state: PreviewStateResponse | null }> {
    const conn = await this.ensureRunning();
    this.lastDraftPath = draftPath;
    this.lastResourceRoot = resourceRoot;

    const cmd: Record<string, unknown> = {
      type: 'load',
      draft_path: draftPath,
    };
    if (resourceRoot) {
      cmd.resource_root = resourceRoot;
    }

    let state: PreviewStateResponse | null = null;
    try {
      state = await this.sendWsCommand(conn.wsUrl, cmd, true);
    } catch (err) {
      process.stderr.write(
        `[yacut-preview] load command warning: ${err instanceof Error ? err.message : String(err)}\n`,
      );
    }

    return {
      connection: {
        ...conn,
        draftPath: this.lastDraftPath,
        resourceRoot: this.lastResourceRoot,
      },
      state,
    };
  }

  public async shutdown(): Promise<boolean> {
    if (this.shuttingDown) return true;
    this.shuttingDown = true;

    const conn = this.getCurrentConnection();
    const proc = this.child;

    if (conn) {
      try {
        await this.sendWsCommand(conn.wsUrl, { type: 'shutdown' }, false);
      } catch {
        // Proceed to close stdin / kill.
      }
    }

    this.lastDraftPath = undefined;
    this.lastResourceRoot = undefined;

    if (!proc) {
      this.handshake = null;
      this.shuttingDown = false;
      return true;
    }

    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(killTimer);
        resolve();
      };

      const killTimer = setTimeout(() => {
        this.killChildImmediate();
        finish();
      }, 1500);

      proc.once('exit', finish);
      try {
        if (!proc.stdin.destroyed) {
          proc.stdin.end();
        }
      } catch {
        this.killChildImmediate();
        finish();
      }
    });

    this.child = null;
    this.handshake = null;
    this.shuttingDown = false;
    return true;
  }

  public async getReviewNotes(): Promise<ReviewNotesResponse> {
    const conn = this.getCurrentConnection();
    if (!conn) {
      return {
        type: 'review_notes',
        draft_path: this.lastDraftPath ?? '',
        resource_root: this.lastResourceRoot ?? '',
        notes: [],
      };
    }
    return this.sendWsReviewNotesCommand(conn.wsUrl, { type: 'get_review_notes' });
  }

  public async clearReviewNotes(): Promise<ReviewNotesResponse> {
    const conn = this.getCurrentConnection();
    if (!conn) {
      return {
        type: 'review_notes',
        draft_path: this.lastDraftPath ?? '',
        resource_root: this.lastResourceRoot ?? '',
        notes: [],
      };
    }
    return this.sendWsReviewNotesCommand(conn.wsUrl, { type: 'clear_review_notes' });
  }

  private sendWsReviewNotesCommand(
    wsUrl: string,
    cmd: Record<string, unknown>,
  ): Promise<ReviewNotesResponse> {
    const empty: ReviewNotesResponse = {
      type: 'review_notes',
      draft_path: this.lastDraftPath ?? '',
      resource_root: this.lastResourceRoot ?? '',
      notes: [],
    };
    return new Promise<ReviewNotesResponse>((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      let settled = false;
      let sent = false;

      const finish = (res: ReviewNotesResponse, err?: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try {
          ws.close();
        } catch {
          // Ignore.
        }
        if (err) reject(err);
        else resolve(res);
      };

      const timer = setTimeout(() => finish(empty), WS_COMMAND_TIMEOUT_MS);

      ws.on('open', () => {
        sent = true;
        ws.send(JSON.stringify(cmd));
      });

      ws.on('message', (data: WebSocket.RawData, isBinary: boolean) => {
        if (isBinary || !sent) return;
        try {
          const parsed = JSON.parse(data.toString('utf8')) as Partial<ReviewNotesResponse>;
          if (parsed && parsed.type === 'review_notes' && Array.isArray(parsed.notes)) {
            if (cmd.type === 'clear_review_notes' && parsed.notes.length > 0) {
              // Ignore initial pre-clear review_notes pushed on connect; wait for post-clear broadcast.
              return;
            }
            finish({
              type: 'review_notes',
              draft_path: typeof parsed.draft_path === 'string' ? parsed.draft_path : '',
              resource_root: typeof parsed.resource_root === 'string' ? parsed.resource_root : '',
              notes: parsed.notes,
            });
          }
        } catch {
          // Ignore non-JSON.
        }
      });

      ws.on('error', (err: Error) => finish(empty, err));
      ws.on('close', () => {
        if (!settled) finish(empty);
      });
    });
  }

  private sendWsCommand(
    wsUrl: string,
    cmd: Record<string, unknown>,
    waitForState: boolean,
  ): Promise<PreviewStateResponse | null> {
    return new Promise<PreviewStateResponse | null>((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      let settled = false;
      let lastState: PreviewStateResponse | null = null;
      let sent = false;

      const finish = (state: PreviewStateResponse | null, err?: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try {
          ws.close();
        } catch {
          // Ignore.
        }
        if (err) reject(err);
        else resolve(state);
      };

      const timer = setTimeout(() => {
        finish(lastState);
      }, WS_COMMAND_TIMEOUT_MS);

      ws.on('open', () => {
        sent = true;
        ws.send(JSON.stringify(cmd));
        if (!waitForState) {
          setTimeout(() => finish(null), 100);
        }
      });

      ws.on('message', (data: WebSocket.RawData, isBinary: boolean) => {
        if (isBinary || !sent) return;
        try {
          const parsed = JSON.parse(data.toString('utf8')) as PreviewStateResponse;
          if (parsed && parsed.type === 'state') {
            lastState = parsed;
            if (cmd.type === 'load') {
              // Skip unsolicited pre-load empty state if sent on connect.
              if (parsed.loaded || parsed.error !== null || (parsed.draft_path && parsed.draft_path.length > 0)) {
                finish(parsed);
              }
            } else {
              finish(parsed);
            }
          }
        } catch {
          // Ignore non-JSON.
        }
      });

      ws.on('error', (err: Error) => {
        finish(null, err);
      });

      ws.on('close', () => {
        if (!settled) {
          finish(lastState);
        }
      });
    });
  }
}
