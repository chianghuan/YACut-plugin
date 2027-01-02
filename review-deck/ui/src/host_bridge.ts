import { App, applyDocumentTheme, applyHostStyleVariables } from '@modelcontextprotocol/ext-apps';
import type { PreviewConnectionInfo } from './protocol';

export interface HostBridgeCallbacks {
  onConnectionInfo: (info: PreviewConnectionInfo) => void;
  onNoServerTarget?: () => void;
  onError: (message: string) => void;
}

function extractConnectionInfo(payload: unknown): PreviewConnectionInfo | null {
  if (!payload || typeof payload !== 'object') return null;
  const obj = payload as Record<string, unknown>;

  // Support both direct structuredContent and wrapped CallToolResult.
  const source =
    obj.structuredContent && typeof obj.structuredContent === 'object'
      ? (obj.structuredContent as Record<string, unknown>)
      : obj;

  const wsUrl = typeof source.wsUrl === 'string' ? source.wsUrl : undefined;
  if (!wsUrl) return null;

  return {
    wsUrl,
    token: typeof source.token === 'string' ? source.token : undefined,
    draftPath: typeof source.draftPath === 'string' ? source.draftPath : undefined,
    resourceRoot: typeof source.resourceRoot === 'string' ? source.resourceRoot : undefined,
  };
}

const MANUAL_CONN_SESSION_KEY = 'yacut.reviewDeck.manualConn.v1';

export function saveManualSessionConnection(wsUrl: string, token?: string): void {
  try {
    window.sessionStorage.setItem(
      MANUAL_CONN_SESSION_KEY,
      JSON.stringify({ wsUrl, ...(token ? { token } : {}) }),
    );
  } catch {
    // Ignore sessionStorage restriction errors.
  }
}

function readManualSessionConnection(): PreviewConnectionInfo | null {
  try {
    const raw = window.sessionStorage.getItem(MANUAL_CONN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const wsUrl = typeof parsed.wsUrl === 'string' ? parsed.wsUrl.trim() : '';
    if (!wsUrl) return null;
    const token = typeof parsed.token === 'string' ? parsed.token : undefined;
    return { wsUrl, token };
  } catch {
    return null;
  }
}

function getStandaloneConnectionInfo(): PreviewConnectionInfo | null {
  const params = new URLSearchParams(window.location.search);
  const wsParam = params.get('ws');
  const token = params.get('token') ?? undefined;
  const draftPath = params.get('draft') ?? undefined;
  const resourceRoot = params.get('resource_root') ?? undefined;

  // URL query params always take precedence over saved per-tab sessionStorage.
  if (wsParam) {
    return { wsUrl: wsParam, token, draftPath, resourceRoot };
  }
  if (
    (window.location.protocol === 'http:' || window.location.protocol === 'https:') &&
    window.location.host
  ) {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const baseWsUrl = `${protocol}//${window.location.host}/ws`;
    if (token) {
      return { wsUrl: baseWsUrl, token, draftPath, resourceRoot };
    }
    const saved = readManualSessionConnection();
    if (saved) {
      return { ...saved, draftPath, resourceRoot };
    }
    return { wsUrl: baseWsUrl, draftPath, resourceRoot };
  }

  return readManualSessionConnection();
}

function hasDirectConnectionParams(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    return Boolean(params.get('token') || params.get('ws'));
  } catch {
    return false;
  }
}

function isLikelyMcpIframe(): boolean {
  if (hasDirectConnectionParams()) {
    return false;
  }
  try {
    return window.parent !== window;
  } catch {
    return true;
  }
}

export class HostBridge {
  private readonly callbacks: HostBridgeCallbacks;
  private app: App | null = null;
  private receivedConnection = false;

  constructor(callbacks: HostBridgeCallbacks) {
    this.callbacks = callbacks;
  }

  public async init(): Promise<void> {
    if (!isLikelyMcpIframe()) {
      const standalone = getStandaloneConnectionInfo();
      if (standalone) {
        this.callbacks.onConnectionInfo(standalone);
      } else {
        this.callbacks.onNoServerTarget?.();
      }
      return;
    }

    const app = new App({ name: 'YACut Review Deck', version: '0.1.0' }, {});
    this.app = app;

    // Register handlers BEFORE connect() so no notifications are missed.
    app.ontoolinput = ({ arguments: args }) => {
      if (args && typeof args === 'object') {
        const draftPath = typeof args.draft_path === 'string' ? args.draft_path : undefined;
        if (draftPath) {
          // Tool is running; final wsUrl arrives in ontoolresult or get_preview_connection.
        }
      }
    };

    app.ontoolresult = (result) => {
      const info = extractConnectionInfo(result);
      if (info) {
        this.receivedConnection = true;
        this.callbacks.onConnectionInfo(info);
      }
    };

    app.onhostcontextchanged = (ctx) => {
      this.applyContext(ctx);
    };

    try {
      await Promise.race([
        app.connect(),
        new Promise<never>((_, reject) => {
          window.setTimeout(() => reject(new Error('MCP host connect timeout')), 2000);
        }),
      ]);
      this.applyContext(app.getHostContext());

      // Fetch live connection info via app-only tool if ontoolresult hasn't delivered it yet.
      if (!this.receivedConnection) {
        try {
          const result = await app.callServerTool({
            name: 'get_preview_connection',
            arguments: {},
          });
          const info = extractConnectionInfo(result);
          if (info) {
            this.receivedConnection = true;
            this.callbacks.onConnectionInfo(info);
          } else {
            this.callbacks.onError('Preview server did not return WebSocket connection details.');
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          this.callbacks.onError(`Failed to get preview connection: ${msg}`);
        }
      }
    } catch {
      // Fallback to standalone mode if framed outside an MCP Apps host.
      this.app = null;
      const standalone = getStandaloneConnectionInfo();
      if (standalone) {
        this.callbacks.onConnectionInfo(standalone);
      } else {
        this.callbacks.onNoServerTarget?.();
      }
    }
  }

  private applyContext(ctx: ReturnType<App['getHostContext']>): void {
    if (!ctx) return;
    if (ctx.theme) {
      applyDocumentTheme(ctx.theme);
      document.documentElement.setAttribute('data-theme', ctx.theme);
    }
    if (ctx.styles?.variables) {
      applyHostStyleVariables(ctx.styles.variables);
    }
  }

  public async refreshConnection(): Promise<void> {
    if (!this.app) {
      const standalone = getStandaloneConnectionInfo();
      if (standalone) {
        this.callbacks.onConnectionInfo(standalone);
      } else {
        this.callbacks.onNoServerTarget?.();
      }
      return;
    }
    try {
      const result = await this.app.callServerTool({
        name: 'get_preview_connection',
        arguments: {},
      });
      const info = extractConnectionInfo(result);
      if (info) {
        this.receivedConnection = true;
        this.callbacks.onConnectionInfo(info);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.callbacks.onError(`Failed to reconnect preview: ${msg}`);
    }
  }

  public canSendMessage(): boolean {
    if (!this.app) return false;
    try {
      return Boolean(this.app.getHostCapabilities()?.message);
    } catch {
      return false;
    }
  }

  public async sendUserMessage(text: string): Promise<{ ok: boolean; error?: string }> {
    if (!this.app || !this.canSendMessage()) {
      return { ok: false, error: 'Host does not support sendMessage in this view.' };
    }
    try {
      const res = await this.app.sendMessage({
        role: 'user',
        content: [{ type: 'text', text }],
      });
      if (res?.isError) {
        return { ok: false, error: 'AGY rejected the message.' };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  }

  public get mcpApp(): App | null {
    return this.app;
  }

  public isMcpHost(): boolean {
    return this.app !== null;
  }

  public hasRetryTarget(): boolean {
    return this.app !== null || getStandaloneConnectionInfo() !== null;
  }
}
