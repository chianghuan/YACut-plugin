import {
  parseBinaryFrame,
  type AgentStatusMessage,
  type ClientCommand,
  type DecodedFrame,
  type PreviewStateMessage,
  type ReviewNotesMessage,
} from './protocol';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

export interface PreviewWsCallbacks {
  onState: (state: PreviewStateMessage) => void;
  onReviewNotes?: (msg: ReviewNotesMessage) => void;
  onAgentStatus?: (msg: AgentStatusMessage) => void;
  onFrame: (frame: DecodedFrame) => void;
  onConnectionChange: (status: ConnectionStatus, detail?: string) => void;
  onError: (message: string) => void;
}

export function buildWsUrl(baseWsUrl: string, token?: string): string {
  if (!token) return baseWsUrl;
  try {
    const url = new URL(baseWsUrl, window.location.href);
    if (!url.searchParams.has('token')) {
      url.searchParams.set('token', token);
    }
    return url.toString();
  } catch {
    const sep = baseWsUrl.includes('?') ? '&' : '?';
    return `${baseWsUrl}${sep}token=${encodeURIComponent(token)}`;
  }
}

export class PreviewWsClient {
  private readonly callbacks: PreviewWsCallbacks;
  private ws: WebSocket | null = null;
  private targetUrl: string | null = null;
  private reconnectTimer: number | null = null;
  private reconnectAttempts = 0;
  private closedByUser = false;

  constructor(callbacks: PreviewWsCallbacks) {
    this.callbacks = callbacks;
  }

  public get currentUrl(): string | null {
    return this.targetUrl;
  }

  public isOpen(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  public connect(wsUrl: string, token?: string): void {
    const fullUrl = buildWsUrl(wsUrl, token);
    if (this.targetUrl === fullUrl && this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.disconnect();
    this.closedByUser = false;
    this.targetUrl = fullUrl;
    this.reconnectAttempts = 0;
    this.openSocket(fullUrl);
  }

  private openSocket(url: string): void {
    this.clearReconnectTimer();
    this.callbacks.onConnectionChange('connecting');

    let socket: WebSocket;
    try {
      socket = new WebSocket(url);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.callbacks.onConnectionChange('disconnected', msg);
      this.callbacks.onError(`WebSocket error: ${msg}`);
      this.scheduleReconnect();
      return;
    }

    socket.binaryType = 'arraybuffer';
    this.ws = socket;

    socket.onopen = () => {
      if (this.ws !== socket) return;
      this.reconnectAttempts = 0;
      this.callbacks.onConnectionChange('connected');
      this.send({ type: 'get_state' });
    };

    socket.onmessage = (event: MessageEvent) => {
      if (this.ws !== socket) return;
      if (event.data instanceof ArrayBuffer) {
        const frame = parseBinaryFrame(event.data);
        if (frame) {
          this.callbacks.onFrame(frame);
        }
        return;
      }
      if (typeof event.data === 'string') {
        try {
          const parsed = JSON.parse(event.data) as
            | PreviewStateMessage
            | ReviewNotesMessage
            | AgentStatusMessage;
          if (parsed && parsed.type === 'state') {
            this.callbacks.onState(parsed);
          } else if (parsed && parsed.type === 'review_notes') {
            this.callbacks.onReviewNotes?.(parsed);
          } else if (parsed && parsed.type === 'agent_status') {
            this.callbacks.onAgentStatus?.(parsed);
          }
        } catch {
          // Ignore malformed JSON messages.
        }
      }
    };

    socket.onerror = () => {
      if (this.ws !== socket) return;
      this.callbacks.onConnectionChange('disconnected', 'Connection error');
    };

    socket.onclose = (ev: CloseEvent) => {
      if (this.ws !== socket) return;
      this.ws = null;
      const reason = ev.reason || (ev.code === 1006 ? 'Server disconnected' : `Closed (${ev.code})`);
      this.callbacks.onConnectionChange('disconnected', reason);
      if (!this.closedByUser) {
        this.scheduleReconnect();
      }
    };
  }

  private scheduleReconnect(): void {
    if (this.closedByUser || !this.targetUrl) return;
    this.clearReconnectTimer();
    const delayMs = Math.min(5000, 500 * Math.pow(2, Math.min(this.reconnectAttempts, 4)));
    this.reconnectAttempts += 1;
    this.reconnectTimer = window.setTimeout(() => {
      if (!this.closedByUser && this.targetUrl) {
        this.openSocket(this.targetUrl);
      }
    }, delayMs);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  public send(cmd: ClientCommand): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    this.ws.send(JSON.stringify(cmd));
    return true;
  }

  public disconnect(): void {
    this.closedByUser = true;
    this.clearReconnectTimer();
    if (this.ws) {
      const s = this.ws;
      this.ws = null;
      try {
        s.close();
      } catch {
        // Ignore close errors.
      }
    }
  }
}
