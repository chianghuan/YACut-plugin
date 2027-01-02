import type { ExportStartPayload } from '../export_catalog';
import { HostBridge, saveManualSessionConnection } from '../host_bridge';
import { type Locale, msg, onLocaleChange } from '../i18n';
import type {
  AnnotationSnapshotSavedMessage,
  BrowseOpenFolderResultMessage,
  BrowseOpenPathResultMessage,
  BrowseSavePathResultMessage,
  ClientCommand,
  ClipBoundsMessage,
  DecodedFrame,
  DraftJsonMessage,
  HitTestResultMessage,
  MediaImportedMessage,
  PreviewConnectionInfo,
  PreviewStateMessage,
  TimelineMessage,
} from '../protocol';
import {
  formatTriggerPromptForAgent,
  parseServerNotes,
  type ReviewStickyNote,
} from '../sticky_notes_types';
import { useDeckStore } from '../store/deck_store';
import { TimelinePlayheadClock } from '../timeline_clock';
import { PreviewWsClient } from '../ws_client';

export interface DeckRuntimeEventMap {
  frame: DecodedFrame;
  state: PreviewStateMessage;
  timeline: TimelineMessage;
  clipBounds: ClipBoundsMessage;
  hitTestResult: HitTestResultMessage;
  annotationSnapshotSaved: AnnotationSnapshotSavedMessage;
  draftJson: DraftJsonMessage;
  browseSavePathResult: BrowseSavePathResultMessage;
  browseOpenPathResult: BrowseOpenPathResultMessage;
  browseOpenFolderResult: BrowseOpenFolderResultMessage;
  reviewNotes: ReviewStickyNote[];
}

type EventKey = keyof DeckRuntimeEventMap;
type Listener<K extends EventKey> = (payload: DeckRuntimeEventMap[K]) => void;

export interface ApplyNotesResult {
  sent: boolean;
  message: string;
}

export class DeckRuntime {
  public readonly clock: TimelinePlayheadClock;
  public readonly wsClient: PreviewWsClient;
  public readonly bridge: HostBridge;

  private readonly listeners: { [K in EventKey]: Set<Listener<K>> } = {
    frame: new Set(),
    state: new Set(),
    timeline: new Set(),
    clipBounds: new Set(),
    hitTestResult: new Set(),
    annotationSnapshotSaved: new Set(),
    draftJson: new Set(),
    browseSavePathResult: new Set(),
    browseOpenPathResult: new Set(),
    browseOpenFolderResult: new Set(),
    reviewNotes: new Set(),
  };

  private initialized = false;
  private disposed = false;
  private autoRewindSent = false;
  private pendingDraftToLoad: { draftPath: string; resourceRoot?: string } | null = null;
  private pendingManualConn: { wsUrl: string; token?: string } | null = null;
  private noteIdSeq = 0;

  // Hidden-tab auto-disconnect state
  private hideDisconnectTimer: number | null = null;
  private disconnectedByHide = false;
  private rootResizeObserver: ResizeObserver | null = null;
  private themeObserver: MutationObserver | null = null;
  private unsubLocale: (() => void) | null = null;

  constructor() {
    this.clock = new TimelinePlayheadClock();

    this.wsClient = new PreviewWsClient({
      onState: (state) => this.handleServerState(state),
      onReviewNotes: (message) => {
        const parsed = parseServerNotes(message.notes, () => {
          this.noteIdSeq += 1;
          return `note-${Date.now()}-${this.noteIdSeq}`;
        });
        useDeckStore.getState().setNotes(parsed);
        this.emit('reviewNotes', parsed);
      },
      onTimeline: (message) => {
        useDeckStore.getState().setTimeline(message);
        this.emit('timeline', message);
      },
      onAgentStatus: (message) => {
        const store = useDeckStore.getState();
        if (message.status === 'editing') {
          store.setAgentStatus('editing', message.note_count);
        } else if (message.status === 'updated') {
          if (store.agentStatus.mode !== 'idle') {
            store.resetAgentStatus();
            store.showToast(msg().toastUpdated);
          }
        }
      },
      onExportStatus: (status) => {
        const store = useDeckStore.getState();
        store.setExportStatus(status);
        if (status.state === 'completed' && status.output_path) {
          store.showToast(`${msg().exportDone}: ${status.output_path}`);
        }
      },
      onExportCapabilities: (caps) => {
        useDeckStore.getState().setExportCapabilities(caps);
      },
      onBrowseSavePathResult: (res) => {
        useDeckStore.getState().setBrowseSavePathResult(res.path, res.cancelled);
        this.emit('browseSavePathResult', res);
      },
      onBrowseOpenPathResult: (res) => {
        this.emit('browseOpenPathResult', res);
        if (!res.cancelled && res.path.trim()) {
          const chosen = res.path.trim();
          const wsDir = useDeckStore.getState().activeWorkspacePath;
          useDeckStore.getState().setLoadError('');
          this.loadDraft(chosen, wsDir || undefined);
        }
      },
      onBrowseOpenFolderResult: (res) => {
        this.emit('browseOpenFolderResult', res);
        if (!res.cancelled && res.path.trim()) {
          const dir = res.path.trim();
          useDeckStore.getState().setActiveWorkspace(dir, '');
          this.loadDraft(dir, dir);
        }
      },
      onDraftJson: (res) => {
        useDeckStore.getState().applyDraftJson(res);
        this.emit('draftJson', res);
      },
      onClipBounds: (res) => {
        this.emit('clipBounds', res);
      },
      onHitTestResult: (res) => {
        this.emit('hitTestResult', res);
      },
      onAnnotationSnapshotSaved: (res) => {
        this.emit('annotationSnapshotSaved', res);
      },
      onDraftReloaded: () => {
        const store = useDeckStore.getState();
        store.setReloadError(null);
        if (store.historyDrawerOpen) {
          this.requestHistoryList();
        }
      },
      onReloadError: (res) => {
        useDeckStore.getState().setReloadError(res.error);
      },
      onMediaImported: (res) => {
        if (res.count <= 0) return;
        const store = useDeckStore.getState();
        store.showToast(formatMediaImportedToast(res, store.locale));
      },
      onHistoryList: (res) => {
        useDeckStore.getState().applyHistoryList(res);
      },
      onHistoryRestore: (res) => {
        const store = useDeckStore.getState();
        store.setHistoryRestoring(false);
        const isZh = store.locale === 'zh-CN' || store.locale === 'zh-TW';
        if (!res.ok) {
          store.showToast(res.error || (isZh ? '恢复历史版本失败' : 'Failed to restore snapshot'));
          return;
        }
        const revLabel = typeof res.to_rev === 'number' ? `#${res.to_rev}` : '';
        const base =
          res.type === 'history_undo'
            ? isZh
              ? `已撤销至版本 ${revLabel}`
              : `Undid to revision ${revLabel}`
            : res.type === 'history_redo'
              ? isZh
                ? `已重做至版本 ${revLabel}`
                : `Redid to revision ${revLabel}`
              : isZh
                ? `已恢复至版本 ${revLabel}`
                : `Restored revision ${revLabel}`;
        const warnCount = res.drifted_assets?.length ?? 0;
        const warnSuffix =
          warnCount > 0
            ? isZh
              ? `（${warnCount} 个外部素材已变更）`
              : ` (${warnCount} external asset(s) drifted)`
            : '';
        store.showToast(`${base}${warnSuffix}`);
      },
      onFrame: (frame) => {
        this.clock.syncFromServer(frame.ptsNs, {
          playing: frame.state === 'playing',
          source: 'frame',
        });
        this.emit('frame', frame);
      },
      onConnectionChange: (status, detail) => {
        const store = useDeckStore.getState();
        store.setConnectionStatus(status, detail);
        store.setHostFlags({
          isMcpHost: this.bridge.isMcpHost(),
          hasRetryTarget: this.bridge.hasRetryTarget(),
        });

        if (status === 'connected' && this.pendingManualConn) {
          saveManualSessionConnection(this.pendingManualConn.wsUrl, this.pendingManualConn.token);
          this.pendingManualConn = null;
        }

        if (status === 'connected' && this.pendingDraftToLoad) {
          const req = this.pendingDraftToLoad;
          this.pendingDraftToLoad = null;
          this.wsClient.send({
            type: 'load',
            draft_path: req.draftPath,
            ...(req.resourceRoot ? { resource_root: req.resourceRoot } : {}),
          });
        }
      },
      onError: (message) => {
        useDeckStore.getState().setErrorBanner(message);
      },
    });

    this.bridge = new HostBridge({
      onConnectionInfo: (info) => this.handleConnectionInfo(info),
      onNoServerTarget: () => {
        const store = useDeckStore.getState();
        store.setHostFlags({
          isMcpHost: this.bridge.isMcpHost(),
          hasRetryTarget: this.bridge.hasRetryTarget(),
        });
        store.setConnectionStatus('disconnected');
      },
      onError: (message) => {
        useDeckStore.getState().setErrorBanner(message);
      },
    });
  }

  public on<K extends EventKey>(event: K, listener: Listener<K>): () => void {
    const set = this.listeners[event] as Set<Listener<K>>;
    set.add(listener);
    return () => {
      set.delete(listener);
    };
  }

  private emit<K extends EventKey>(event: K, payload: DeckRuntimeEventMap[K]): void {
    const set = this.listeners[event] as Set<Listener<K>>;
    for (const fn of set) {
      fn(payload);
    }
  }

  public async init(): Promise<void> {
    if (this.initialized || this.disposed) return;
    this.initialized = true;

    this.unsubLocale = onLocaleChange((loc) => {
      useDeckStore.getState().syncLocaleFromI18n(loc);
    });

    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
      this.themeObserver = new MutationObserver(() => {
        const attr = document.documentElement.getAttribute('data-theme');
        const nextTheme = attr === 'dark' || attr === 'light' ? attr : 'system';
        if (useDeckStore.getState().theme !== nextTheme) {
          useDeckStore.setState({ theme: nextTheme });
        }
      });
      this.themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme'],
      });
    }

    this.bindVisibilityLifecycle();
    await this.bridge.init();
    useDeckStore.getState().setHostFlags({
      isMcpHost: this.bridge.isMcpHost(),
      hasRetryTarget: this.bridge.hasRetryTarget(),
    });
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.unbindVisibilityLifecycle();
    this.themeObserver?.disconnect();
    this.themeObserver = null;
    this.unsubLocale?.();
    this.unsubLocale = null;
    this.clock.dispose();
    this.wsClient.disconnect();
  }

  private handleServerState(state: PreviewStateMessage): void {
    const prevState = useDeckStore.getState().serverState?.state ?? null;

    this.clock.syncFromServer(state.pts_ns, {
      durationNs: state.duration_ns,
      playing: state.state === 'playing',
      speed: state.speed,
      source: 'state',
    });

    // EOS auto-rewind
    const atEos =
      state.loaded &&
      state.duration_ns > 0 &&
      state.pts_ns >= Math.max(0, state.duration_ns - 50_000_000);
    if (state.state === 'playing' || !atEos) {
      this.autoRewindSent = false;
    } else if (prevState === 'playing' && !this.autoRewindSent && this.wsClient.isOpen()) {
      this.autoRewindSent = true;
      this.wsClient.send({ type: 'seek', pts_ns: 0 });
    }

    useDeckStore.getState().applyServerState(state);
    this.emit('state', state);

    if (!state.loaded) {
      if (this.pendingDraftToLoad && this.wsClient.isOpen()) {
        const req = this.pendingDraftToLoad;
        this.pendingDraftToLoad = null;
        this.wsClient.send({
          type: 'load',
          draft_path: req.draftPath,
          ...(req.resourceRoot ? { resource_root: req.resourceRoot } : {}),
        });
      }
    } else {
      this.pendingDraftToLoad = null;
    }
  }

  private handleConnectionInfo(info: PreviewConnectionInfo): void {
    const store = useDeckStore.getState();
    store.setHostFlags({
      isMcpHost: this.bridge.isMcpHost(),
      hasRetryTarget: this.bridge.hasRetryTarget(),
    });

    if (info.draftPath) {
      if (store.agentStatus.mode !== 'idle') {
        store.resetAgentStatus();
        store.showToast(msg().toastUpdated);
      }
      const cur = store.serverState;
      const alreadyLoadedSame = cur?.loaded && cur.draft_path === info.draftPath;
      if (!alreadyLoadedSame) {
        if (this.wsClient.isOpen()) {
          this.wsClient.send({
            type: 'load',
            draft_path: info.draftPath,
            ...(info.resourceRoot ? { resource_root: info.resourceRoot } : {}),
          });
        } else {
          this.pendingDraftToLoad = {
            draftPath: info.draftPath,
            resourceRoot: info.resourceRoot,
          };
        }
      }
    }

    this.wsClient.connect(info.wsUrl, info.token);
  }

  // --- Hidden-tab auto-disconnect ---

  private isViewVisible(): boolean {
    if (typeof document === 'undefined') return true;
    if (document.hidden) return false;
    const rect = document.documentElement.getBoundingClientRect();
    return rect.width > 1 && rect.height > 1;
  }

  private readonly handleVisibilityOrSize = (): void => {
    if (this.isViewVisible()) {
      if (this.hideDisconnectTimer !== null) {
        window.clearTimeout(this.hideDisconnectTimer);
        this.hideDisconnectTimer = null;
      }
      if (this.disconnectedByHide) {
        this.disconnectedByHide = false;
        void this.bridge.refreshConnection();
      }
    } else if (this.hideDisconnectTimer === null && !this.disconnectedByHide) {
      this.hideDisconnectTimer = window.setTimeout(() => {
        this.hideDisconnectTimer = null;
        if (!this.isViewVisible()) {
          this.disconnectedByHide = true;
          if (this.wsClient.isOpen()) {
            this.wsClient.send({ type: 'pause' });
          }
          this.wsClient.disconnect();
        }
      }, 1500);
    }
  };

  private readonly handlePageHide = (): void => {
    this.wsClient.disconnect();
  };

  private bindVisibilityLifecycle(): void {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    document.addEventListener('visibilitychange', this.handleVisibilityOrSize);
    window.addEventListener('pagehide', this.handlePageHide);
    if (typeof ResizeObserver !== 'undefined') {
      this.rootResizeObserver = new ResizeObserver(this.handleVisibilityOrSize);
      this.rootResizeObserver.observe(document.documentElement);
    }
  }

  private unbindVisibilityLifecycle(): void {
    if (this.hideDisconnectTimer !== null) {
      window.clearTimeout(this.hideDisconnectTimer);
      this.hideDisconnectTimer = null;
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityOrSize);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('pagehide', this.handlePageHide);
    }
    this.rootResizeObserver?.disconnect();
    this.rootResizeObserver = null;
  }

  // --- Public Action Methods ---

  public sendCommand(cmd: ClientCommand): boolean {
    return this.wsClient.send(cmd);
  }

  public getHttpOriginAndToken(): { origin: string; token: string } | null {
    return this.wsClient.getHttpOriginAndToken();
  }

  public canSendMessage(): boolean {
    return this.bridge.canSendMessage();
  }

  public loadDraft(draftPath: string, resourceRoot?: string): void {
    const trimmed = draftPath.trim();
    if (!trimmed) return;
    if (this.wsClient.isOpen()) {
      this.wsClient.send({
        type: 'load',
        draft_path: trimmed,
        ...(resourceRoot ? { resource_root: resourceRoot } : {}),
      });
    } else {
      this.pendingDraftToLoad = { draftPath: trimmed, resourceRoot };
    }
  }

  public unloadWorkspace(): void {
    useDeckStore.getState().clearWorkspace();
    if (this.wsClient.isOpen()) {
      this.wsClient.send({ type: 'unload' });
    }
  }

  public browseOpenPath(initialPath?: string): void {
    if (this.wsClient.isOpen()) {
      this.wsClient.send({
        type: 'browse_open_path',
        ...(initialPath ? { initial_path: initialPath } : {}),
      });
    }
  }

  public browseOpenFolder(initialPath?: string): void {
    if (this.wsClient.isOpen()) {
      this.wsClient.send({
        type: 'browse_open_folder',
        ...(initialPath ? { initial_path: initialPath } : {}),
      });
    }
  }

  public workspaceAddMedia(workspaceDir: string): void {
    useDeckStore.getState().setLoadError('');
    if (this.wsClient.isOpen()) {
      this.wsClient.send({ type: 'workspace_add_media', workspace_dir: workspaceDir });
    }
  }

  public workspaceCreateBlankDraft(workspaceDir: string): void {
    useDeckStore.getState().setLoadError('');
    if (this.wsClient.isOpen()) {
      this.wsClient.send({ type: 'workspace_create_blank_draft', workspace_dir: workspaceDir });
    }
  }

  public draftAppendMedia(mode: 'append_to_draft' | 'import_only' = 'append_to_draft'): void {
    useDeckStore.getState().setLoadError('');
    if (this.wsClient.isOpen()) {
      this.wsClient.send({ type: 'draft_append_media', mode });
    }
  }

  public manualConnect(wsUrl: string, token?: string): void {
    this.pendingManualConn = { wsUrl, token };
    useDeckStore.getState().setConnectionStatus('connecting');
    this.wsClient.connect(wsUrl, token);
  }

  public reconnect(): void {
    useDeckStore.getState().setConnectionStatus('connecting');
    void this.bridge.refreshConnection();
  }

  public togglePlay(): void {
    const isPlaying = useDeckStore.getState().serverState?.state === 'playing';
    this.wsClient.send({ type: isPlaying ? 'pause' : 'play' });
  }

  public play(): void {
    this.wsClient.send({ type: 'play' });
  }

  public pause(): void {
    this.wsClient.send({ type: 'pause' });
  }

  public seek(ptsNs: number): void {
    this.clock.jumpTo(ptsNs, 400);
    this.wsClient.send({ type: 'seek', pts_ns: ptsNs });
  }

  public scrubBegin(): void {
    this.wsClient.send({ type: 'scrub_begin' });
  }

  public scrubTo(ptsNs: number): void {
    this.wsClient.send({ type: 'scrub_to', pts_ns: ptsNs });
  }

  public scrubEnd(ptsNs?: number): void {
    this.wsClient.send({
      type: 'scrub_end',
      ...(typeof ptsNs === 'number' ? { pts_ns: ptsNs } : {}),
    });
  }

  public setVolume(volume: number): void {
    this.wsClient.send({ type: 'set_volume', volume });
  }

  public setMute(muted: boolean): void {
    this.wsClient.send({ type: 'set_mute', muted });
  }

  public toggleMute(): void {
    const muted = useDeckStore.getState().serverState?.muted ?? false;
    this.wsClient.send({ type: 'set_mute', muted: !muted });
  }

  public setSpeed(speed: number): void {
    this.wsClient.send({ type: 'set_speed', speed });
  }

  public setPreviewSettings(maxEdge?: number, fps?: number): void {
    this.wsClient.send({
      type: 'set_preview_settings',
      ...(typeof maxEdge === 'number' ? { max_edge: maxEdge } : {}),
      ...(typeof fps === 'number' ? { fps } : {}),
    });
  }

  public setCanvasAspect(width: number, height: number): void {
    this.wsClient.send({ type: 'set_canvas_aspect', width, height });
  }

  public requestDraftJson(): void {
    useDeckStore.getState().setDraftJsonLoading();
    this.wsClient.send({ type: 'get_draft_json' });
  }

  public startExport(payload: ExportStartPayload): void {
    this.wsClient.send({ type: 'start_export', ...payload });
  }

  public cancelExport(): void {
    this.wsClient.send({ type: 'cancel_export' });
  }

  public browseSavePath(opts: { default_path?: string; format?: string }): void {
    this.wsClient.send({ type: 'browse_save_path', ...opts });
  }

  public syncReviewNotes(notes: ReviewStickyNote[]): void {
    useDeckStore.getState().setNotes(notes);
    if (this.wsClient.isOpen()) {
      this.wsClient.send({ type: 'set_review_notes', notes });
    }
  }

  public requestClipBounds(req: {
    req_id: number;
    track_id: string;
    clip_id: string;
    pts_ns: number;
  }): boolean {
    return this.wsClient.send({ type: 'get_clip_bounds', ...req });
  }

  public requestHitTest(req: { req_id: number; pts_ns: number; x: number; y: number }): boolean {
    return this.wsClient.send({ type: 'hit_test', ...req });
  }

  public saveAnnotationSnapshot(req: { note_id: string; png_base64: string }): boolean {
    return this.wsClient.send({ type: 'save_annotation_snapshot', ...req });
  }

  public requestHistoryList(limit?: number): boolean {
    useDeckStore.getState().setHistoryLoading();
    return this.wsClient.send({
      type: 'history_list',
      ...(typeof limit === 'number' ? { limit } : {}),
    });
  }

  public historyUndo(steps = 1): boolean {
    useDeckStore.getState().setHistoryRestoring(true);
    return this.wsClient.send({ type: 'history_undo', steps });
  }

  public historyRedo(steps = 1): boolean {
    useDeckStore.getState().setHistoryRestoring(true);
    return this.wsClient.send({ type: 'history_redo', steps });
  }

  public historyRestore(rev: number): boolean {
    useDeckStore.getState().setHistoryRestoring(true);
    return this.wsClient.send({ type: 'history_restore', rev });
  }

  public async applyNotes(
    notesOverride?: ReviewStickyNote[],
    draftPathOverride?: string,
  ): Promise<ApplyNotesResult> {
    const store = useDeckStore.getState();
    const notes = notesOverride ?? store.notes;
    const draftPath = draftPathOverride ?? store.serverState?.draft_path ?? '';

    if (this.wsClient.isOpen()) {
      this.wsClient.send({ type: 'set_review_notes', notes });
    }

    const prompt = formatTriggerPromptForAgent(notes, draftPath);
    const m = msg();

    if (this.bridge.canSendMessage()) {
      const res = await this.bridge.sendUserMessage(prompt);
      if (res.ok) {
        store.setAgentStatus('editing', notes.length);
        const message = m.toastSentAgy(notes.length);
        store.showToast(message);
        return { sent: true, message };
      }
      const message = m.toastSendFailed(res.error ?? 'Unknown error');
      store.showToast(message);
      return { sent: false, message };
    }

    try {
      await navigator.clipboard.writeText(prompt);
      store.setAgentStatus('awaiting', notes.length);
      const message = m.toastCopied(notes.length);
      store.showToast(message);
      return { sent: false, message };
    } catch {
      store.setAgentStatus('awaiting', notes.length);
      const message = m.toastSyncedFallback(notes.length);
      store.showToast(message);
      return { sent: false, message };
    }
  }
}

function formatMediaImportedToast(res: MediaImportedMessage, locale: Locale): string {
  const n = res.count;
  if (res.mode === 'import_only') {
    if (locale === 'zh-CN') {
      return `已导入 ${n} 个素材到 media/，可在对话框告诉 /yacut 怎么编排`;
    }
    if (locale === 'zh-TW') {
      return `已匯入 ${n} 個素材到 media/，可在對話框告訴 /yacut 怎麼編排`;
    }
    return `Imported ${n} ${n === 1 ? 'file' : 'files'} to media/ — tell /yacut how to arrange them`;
  }
  if (locale === 'zh-CN') {
    return `已添加 ${n} 个素材到当前草稿`;
  }
  if (locale === 'zh-TW') {
    return `已新增 ${n} 個素材到目前草稿`;
  }
  return `Added ${n} ${n === 1 ? 'clip' : 'clips'} to the current draft`;
}

let sharedRuntime: DeckRuntime | null = null;

export function getDeckRuntime(): DeckRuntime {
  if (!sharedRuntime) {
    sharedRuntime = new DeckRuntime();
  }
  return sharedRuntime;
}

export function resetDeckRuntimeForTests(): void {
  sharedRuntime?.dispose();
  sharedRuntime = null;
}
