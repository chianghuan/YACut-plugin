import {
  type AgentStatusMessage,
  type AnnotationSnapshotSavedMessage,
  type BrowseOpenFolderResultMessage,
  type BrowseOpenPathResultMessage,
  type BrowseSavePathResultMessage,
  type ClientCommand,
  type ClipBoundsMessage,
  type DecodedFrame,
  type DraftJsonMessage,
  type DraftReloadedMessage,
  type ExportCapabilitiesMessage,
  type ExportStatusMessage,
  type HistoryListMessage,
  type HistoryRestoreMessage,
  type HitTestResultMessage,
  type MediaImportedMessage,
  type PreviewStateMessage,
  parseBinaryFrame,
  type ReloadErrorMessage,
  type ReviewNotesMessage,
  type TimelineMessage,
} from './protocol';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

export interface PreviewWsCallbacks {
  onState: (state: PreviewStateMessage) => void;
  onReviewNotes?: (msg: ReviewNotesMessage) => void;
  onTimeline?: (msg: TimelineMessage) => void;
  onAgentStatus?: (msg: AgentStatusMessage) => void;
  onExportStatus?: (msg: ExportStatusMessage) => void;
  onExportCapabilities?: (msg: ExportCapabilitiesMessage) => void;
  onBrowseSavePathResult?: (msg: BrowseSavePathResultMessage) => void;
  onBrowseOpenPathResult?: (msg: BrowseOpenPathResultMessage) => void;
  onBrowseOpenFolderResult?: (msg: BrowseOpenFolderResultMessage) => void;
  onDraftJson?: (msg: DraftJsonMessage) => void;
  onClipBounds?: (msg: ClipBoundsMessage) => void;
  onHitTestResult?: (msg: HitTestResultMessage) => void;
  onAnnotationSnapshotSaved?: (msg: AnnotationSnapshotSavedMessage) => void;
  onDraftReloaded?: (msg: DraftReloadedMessage) => void;
  onReloadError?: (msg: ReloadErrorMessage) => void;
  onMediaImported?: (msg: MediaImportedMessage) => void;
  onHistoryList?: (msg: HistoryListMessage) => void;
  onHistoryRestore?: (msg: HistoryRestoreMessage) => void;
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

  public getHttpOriginAndToken(): { origin: string; token: string } | null {
    if (!this.targetUrl) return null;
    try {
      const u = new URL(this.targetUrl, window.location.href);
      const proto = u.protocol === 'wss:' ? 'https:' : 'http:';
      return {
        origin: `${proto}//${u.host}`,
        token: u.searchParams.get('token') ?? '',
      };
    } catch {
      return null;
    }
  }

  public isOpen(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  public connect(wsUrl: string, token?: string): void {
    const fullUrl = buildWsUrl(wsUrl, token);
    if (
      this.targetUrl === fullUrl &&
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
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
            | TimelineMessage
            | AgentStatusMessage
            | ExportStatusMessage
            | ExportCapabilitiesMessage
            | BrowseSavePathResultMessage
            | BrowseOpenPathResultMessage
            | BrowseOpenFolderResultMessage
            | DraftJsonMessage
            | ClipBoundsMessage
            | HitTestResultMessage
            | AnnotationSnapshotSavedMessage
            | DraftReloadedMessage
            | ReloadErrorMessage
            | MediaImportedMessage
            | HistoryListMessage
            | HistoryRestoreMessage;
          if (parsed && parsed.type === 'state') {
            this.callbacks.onState(parsed);
          } else if (parsed && parsed.type === 'review_notes') {
            this.callbacks.onReviewNotes?.(parsed);
          } else if (parsed && parsed.type === 'timeline') {
            this.callbacks.onTimeline?.(parsed);
          } else if (parsed && parsed.type === 'agent_status') {
            this.callbacks.onAgentStatus?.(parsed);
          } else if (parsed && parsed.type === 'export_status') {
            this.callbacks.onExportStatus?.(parsed);
          } else if (parsed && parsed.type === 'export_capabilities') {
            this.callbacks.onExportCapabilities?.(parsed);
          } else if (parsed && parsed.type === 'browse_save_path_result') {
            this.callbacks.onBrowseSavePathResult?.(parsed);
          } else if (parsed && parsed.type === 'browse_open_path_result') {
            this.callbacks.onBrowseOpenPathResult?.(parsed);
          } else if (parsed && parsed.type === 'browse_open_folder_result') {
            this.callbacks.onBrowseOpenFolderResult?.(parsed);
          } else if (parsed && parsed.type === 'draft_json') {
            this.callbacks.onDraftJson?.(parsed);
          } else if (parsed && parsed.type === 'clip_bounds') {
            this.callbacks.onClipBounds?.(parsed);
          } else if (parsed && parsed.type === 'hit_test_result') {
            this.callbacks.onHitTestResult?.(parsed);
          } else if (parsed && parsed.type === 'annotation_snapshot_saved') {
            this.callbacks.onAnnotationSnapshotSaved?.(parsed);
          } else if (parsed && parsed.type === 'draft_reloaded') {
            this.callbacks.onDraftReloaded?.(parsed);
          } else if (parsed && parsed.type === 'reload_error') {
            this.callbacks.onReloadError?.(parsed);
          } else if (parsed && parsed.type === 'media_imported') {
            this.callbacks.onMediaImported?.(parsed);
          } else if (parsed && parsed.type === 'history_list') {
            this.callbacks.onHistoryList?.(parsed);
          } else if (
            parsed &&
            (parsed.type === 'history_undo' ||
              parsed.type === 'history_redo' ||
              parsed.type === 'history_restore')
          ) {
            this.callbacks.onHistoryRestore?.(parsed);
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
      const reason =
        ev.reason || (ev.code === 1006 ? 'Server disconnected' : `Closed (${ev.code})`);
      this.callbacks.onConnectionChange('disconnected', reason);
      if (!this.closedByUser) {
        this.scheduleReconnect();
      }
    };
  }

  private scheduleReconnect(): void {
    if (this.closedByUser || !this.targetUrl) return;
    this.clearReconnectTimer();
    const delayMs = Math.min(5000, 500 * 2 ** Math.min(this.reconnectAttempts, 4));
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
