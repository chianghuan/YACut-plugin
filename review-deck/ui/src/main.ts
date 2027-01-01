import './styles/base.css';
import './styles/controls.css';
import './styles/timeline.css';
import './styles/timeline_annotations.css';
import './styles/sticky_notes.css';
import './styles/overlays.css';
import './styles/popovers.css';
import './styles/export_popover.css';
import './styles/draft_viewer.css';
import { AgentStatusBar } from './agent_status';
import { CanvasRenderer } from './canvas_renderer';
import {
  CanvasToolsController,
  SafeAreaOverlayController,
} from './canvas_tools';
import { PreviewControls } from './controls';
import { DraftViewerModal } from './draft_viewer';
import { ExportPopoverController } from './export_popover';
import { HostBridge } from './host_bridge';
import { HoverBoundsOverlayController } from './hover_bounds_overlay';
import {
  getLocale,
  isRtlLocale,
  type Locale,
  msg,
  onLocaleChange,
  SUPPORTED_LOCALES,
  setLocale,
} from './i18n';
import { PreviewSettingsController } from './preview_settings';
import type { PreviewConnectionInfo, PreviewStateMessage } from './protocol';
import { formatTriggerPromptForAgent, StickyNotesController } from './sticky_notes';
import { TimelinePlayheadClock } from './timeline_clock';
import { TimelinePanelController } from './timeline_panel';
import { PreviewWsClient } from './ws_client';

function requireEl(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing #${id}`);
  }
  return el;
}

function bootstrap(): void {
  const canvas = document.getElementById('preview-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('Missing #preview-canvas');
  }

  const renderer = new CanvasRenderer(canvas);
  const playheadClock = new TimelinePlayheadClock();
  let lastState: PreviewStateMessage | null = null;
  let pendingDraftToLoad: { draftPath: string; resourceRoot?: string } | null = null;

  const controls = new PreviewControls({
    clock: playheadClock,
    onTogglePlay: () => {
      wsClient.send({ type: controls.isPlaying ? 'pause' : 'play' });
    },
    onScrubBegin: () => {
      wsClient.send({ type: 'scrub_begin' });
    },
    onScrubTo: (ptsNs) => {
      wsClient.send({ type: 'scrub_to', pts_ns: ptsNs });
    },
    onScrubEnd: (ptsNs) => {
      wsClient.send({ type: 'scrub_end', pts_ns: ptsNs });
    },
    onSetVolume: (volume) => {
      wsClient.send({ type: 'set_volume', volume });
    },
    onSetMute: (muted) => {
      wsClient.send({ type: 'set_mute', muted });
    },
    onSetSpeed: (speed) => {
      wsClient.send({ type: 'set_speed', speed });
    },
    onLoadPath: (draftPath) => {
      if (wsClient.isOpen()) {
        wsClient.send({ type: 'load', draft_path: draftPath });
      } else {
        pendingDraftToLoad = { draftPath };
      }
    },
  });

  let autoRewindSent = false;

  const wsClient = new PreviewWsClient({
    onState: (state) => {
      const prevState = lastState?.state ?? null;
      const prevDraftPath = lastState?.draft_path ?? '';
      lastState = state;
      playheadClock.syncFromServer(state.pts_ns, {
        durationNs: state.duration_ns,
        playing: state.state === 'playing',
        speed: state.speed,
        source: 'state',
      });
      const atEos =
        state.loaded &&
        state.duration_ns > 0 &&
        state.pts_ns >= Math.max(0, state.duration_ns - 50_000_000);
      if (state.state === 'playing' || !atEos) {
        autoRewindSent = false;
      } else if (prevState === 'playing' && !autoRewindSent && wsClient.isOpen()) {
        autoRewindSent = true;
        wsClient.send({ type: 'seek', pts_ns: 0 });
      }
      controls.applyState(state);
      previewSettings.applyState(state);
      canvasTools.applyState(state);
      safeAreaOverlay.applyState(state);
      exportPopover.setLoaded(state.loaded);
      draftViewer.setLoaded(state.loaded, state.draft_path);
      timelinePanel.setLoaded(state.loaded);
      stickyNotes.syncTimeline();
      if (!state.loaded) {
        controls.setReloadError(null);
        hoverBounds.clearCache();
        renderer.clear();
        stickyNotes.reposition();
        safeAreaOverlay.reposition();
        if (pendingDraftToLoad) {
          const req = pendingDraftToLoad;
          pendingDraftToLoad = null;
          wsClient.send({
            type: 'load',
            draft_path: req.draftPath,
            ...(req.resourceRoot ? { resource_root: req.resourceRoot } : {}),
          });
        }
      } else {
        if (state.draft_path !== prevDraftPath) {
          hoverBounds.clearCache();
        }
        pendingDraftToLoad = null;
        stickyNotes.reposition();
      }
    },
    onReviewNotes: (msg) => {
      stickyNotes.syncNotesFromServer(msg.notes);
      timelinePanel.setReviewNotes(stickyNotes.getNotes());
      if (msg.notes.length === 0 && agentStatus.isActive()) {
        agentStatus.reset();
      }
    },
    onTimeline: (msg) => {
      hoverBounds.clearCache();
      timelinePanel.setTimeline(msg);
      if (timelinePanel.needsSidecarDraftMeta() && wsClient.isOpen()) {
        wsClient.send({ type: 'get_draft_json' });
      }
    },
    onAgentStatus: (msg) => {
      if (msg.status === 'editing') {
        agentStatus.showEditing(msg.note_count);
      } else if (msg.status === 'updated') {
        agentStatus.markUpdated();
      }
    },
    onExportStatus: (status) => {
      exportPopover.applyExportStatus(status);
      if (status.state === 'completed' && status.output_path) {
        stickyNotes.showToast(`${msg().exportDone}: ${status.output_path}`);
      }
    },
    onExportCapabilities: (caps) => {
      exportPopover.applyCapabilities(caps);
    },
    onBrowseSavePathResult: (res) => {
      exportPopover.applyBrowseSavePathResult(res.path, res.cancelled);
    },
    onDraftJson: (res) => {
      draftViewer.applyDraftJson(res);
      timelinePanel.applyDraftJson(res);
    },
    onClipBounds: (res) => {
      hoverBounds.handleClipBounds(res);
    },
    onHitTestResult: (res) => {
      stickyNotes.handleHitTestResult(res);
    },
    onAnnotationSnapshotSaved: (res) => {
      stickyNotes.handleAnnotationSnapshotSaved(res);
    },
    onDraftReloaded: () => {
      controls.setReloadError(null);
    },
    onReloadError: (res) => {
      controls.setReloadError(res.error);
    },
    onFrame: (frame) => {
      renderer.enqueueFrame(frame);
      playheadClock.syncFromServer(frame.ptsNs, {
        playing: frame.state === 'playing',
        source: 'frame',
      });
      controls.applyFrameState(frame.state);
    },
    onConnectionChange: (status, detail) => {
      controls.setConnectionStatus(status, detail);
      if (status === 'disconnected') {
        agentStatus.reset();
        controls.setReloadError(null);
        hoverBounds.clearCache();
      }
      if (status === 'connected' && pendingDraftToLoad) {
        const req = pendingDraftToLoad;
        pendingDraftToLoad = null;
        wsClient.send({
          type: 'load',
          draft_path: req.draftPath,
          ...(req.resourceRoot ? { resource_root: req.resourceRoot } : {}),
        });
      }
    },
    onError: (msg) => {
      controls.setError(msg);
    },
  });

  const handleConnectionInfo = (info: PreviewConnectionInfo) => {
    if (info.draftPath) {
      agentStatus.markUpdated();
      const alreadyLoadedSame = lastState?.loaded && lastState.draft_path === info.draftPath;
      if (!alreadyLoadedSame) {
        if (wsClient.isOpen()) {
          wsClient.send({
            type: 'load',
            draft_path: info.draftPath,
            ...(info.resourceRoot ? { resource_root: info.resourceRoot } : {}),
          });
        } else {
          pendingDraftToLoad = {
            draftPath: info.draftPath,
            resourceRoot: info.resourceRoot,
          };
        }
      }
    }
    wsClient.connect(info.wsUrl, info.token);
  };

  const bridge = new HostBridge({
    onConnectionInfo: handleConnectionInfo,
    onError: (msg) => controls.setError(msg),
  });

  const stickyNotes = new StickyNotesController({
    stageEl: requireEl('stage'),
    layerEl: requireEl('sticky-layer'),
    svgEl: requireEl('sticky-svg') as unknown as SVGSVGElement,
    scrubberMarkersEl: requireEl('scrubber-markers'),
    notesToggleBtn: requireEl('notes-toggle-btn') as HTMLButtonElement,
    notesDrawerEl: requireEl('notes-drawer'),
    applyNowBtn: requireEl('apply-now-btn') as HTMLButtonElement,
    toastEl: requireEl('toast-banner'),
    getPreviewCanvas: () => canvas,
    getVideoRectCss: () => renderer.getVideoRectCss(),
    getPlaybackContext: () => ({
      loaded: controls.isLoaded,
      playing: controls.isPlaying,
      ptsNs: controls.currentTimeNs,
      durationNs: controls.totalDurationNs,
      draftPath: lastState?.draft_path ?? '',
    }),
    onPauseForNote: () => {
      wsClient.send({ type: 'pause' });
    },
    onSeekTo: (ptsNs) => {
      playheadClock.jumpTo(ptsNs, 400);
      wsClient.send({ type: 'seek', pts_ns: ptsNs });
    },
    onNotesChange: (notes) => {
      timelinePanel.setReviewNotes(notes);
      if (wsClient.isOpen()) {
        wsClient.send({ type: 'set_review_notes', notes });
      }
    },
    onHoverNote: (note) => {
      timelinePanel.highlightNote(note);
    },
    onEditingNoteChange: (noteId) => {
      timelinePanel.setEditingNote(noteId);
    },
    onEditTimelineTarget: (target) => {
      timelinePanel.selectTarget(target);
    },
    getTimelineNoteAnchorClientX: (note) => timelinePanel.getNoteAnchorClientX(note),
    onDismissExternalPopovers: () => {
      let dismissed = false;
      if (previewSettings.isOpen) {
        previewSettings.close();
        dismissed = true;
      }
      if (canvasTools.isOpen) {
        canvasTools.close();
        dismissed = true;
      }
      if (exportPopover.isOpen) {
        exportPopover.close();
        dismissed = true;
      }
      if (draftViewer.isOpen) {
        draftViewer.close();
        dismissed = true;
      }
      return dismissed;
    },
    onPopoverClose: () => {
      timelinePanel.clearSelection();
      hoverBounds.showHitTestResult(null);
    },
    onRequestHitTest: (req) => wsClient.send({ type: 'hit_test', ...req }),
    onSaveAnnotationSnapshot: (req) => wsClient.send({ type: 'save_annotation_snapshot', ...req }),
    onHitTestHighlight: (res) => hoverBounds.showHitTestResult(res),
    onApplyNotes: async (notes, draftPath) => {
      if (wsClient.isOpen()) {
        wsClient.send({ type: 'set_review_notes', notes });
      }
      const prompt = formatTriggerPromptForAgent(notes, draftPath);
      const m = msg();
      if (bridge.canSendMessage()) {
        const res = await bridge.sendUserMessage(prompt);
        if (res.ok) {
          agentStatus.showEditing(notes.length);
          return {
            sent: true,
            message: m.toastSentAgy(notes.length),
          };
        }
        return {
          sent: false,
          message: m.toastSendFailed(res.error ?? 'Unknown error'),
        };
      }
      try {
        await navigator.clipboard.writeText(prompt);
        agentStatus.showAwaitingPaste(notes.length);
        return {
          sent: false,
          message: m.toastCopied(notes.length),
        };
      } catch {
        agentStatus.showAwaitingPaste(notes.length);
        return {
          sent: false,
          message: m.toastSyncedFallback(notes.length),
        };
      }
    },
  });

  const agentStatus = new AgentStatusBar({
    barEl: requireEl('agent-status-bar'),
    textEl: requireEl('agent-status-text'),
    dismissBtn: requireEl('agent-status-dismiss') as HTMLButtonElement,
    onUpdatedToast: (msg) => stickyNotes.showToast(msg),
  });

  const hoverBounds = new HoverBoundsOverlayController({
    svgEl: requireEl('hover-bounds-svg') as unknown as SVGSVGElement,
    getVideoRectCss: () => renderer.getVideoRectCss(),
    getPtsNs: () => playheadClock.currentPtsNs,
    requestBounds: (req) => wsClient.send({ type: 'get_clip_bounds', ...req }),
  });

  playheadClock.onPtsChange((ptsNs) => {
    hoverBounds.onPlayheadChange(ptsNs);
  });

  const timelinePanel = new TimelinePanelController({
    clock: playheadClock,
    footerEl: requireEl('controls-footer'),
    toggleBtn: requireEl('timeline-toggle-btn') as HTMLButtonElement,
    resizeHandleEl: document.getElementById('tl-resize-handle'),
    labelsEl: requireEl('tl-labels'),
    scrollEl: requireEl('tl-scroll'),
    contentEl: requireEl('tl-content'),
    rulerEl: requireEl('tl-ruler'),
    rulerBottomEl: requireEl('tl-ruler-bottom'),
    tracksEl: requireEl('tl-tracks'),
    playheadEl: requireEl('tl-playhead'),
    getOriginAndToken: () => wsClient.getHttpOriginAndToken(),
    onScrubBegin: () => wsClient.send({ type: 'scrub_begin' }),
    onScrubTo: (ptsNs) => wsClient.send({ type: 'scrub_to', pts_ns: ptsNs }),
    onScrubEnd: (ptsNs) => wsClient.send({ type: 'scrub_end', pts_ns: ptsNs }),
    onSeekTo: (ptsNs) => wsClient.send({ type: 'seek', pts_ns: ptsNs }),
    onSelectObjectForNote: (target, ptsNs, anchorClientX) => {
      stickyNotes.openTimelineNoteComposer(target, ptsNs, anchorClientX);
    },
    onEditNote: (note) => {
      stickyNotes.openEditNote(note);
    },
    onHoverClip: (clip) => {
      hoverBounds.setHoveredClip(clip);
    },
  });

  const previewSettings = new PreviewSettingsController({
    btnEl: requireEl('preview-settings-btn') as HTMLButtonElement,
    popoverEl: requireEl('preview-settings-popover'),
    onBeforeOpen: () => {
      exportPopover.close();
      canvasTools.close();
      stickyNotes.closeDrawer();
    },
    onApply: ({ maxEdge, fps }) => {
      wsClient.send({ type: 'set_preview_settings', max_edge: maxEdge, fps });
    },
  });

  const canvasTools = new CanvasToolsController({
    groupEl: requireEl('canvas-tools-group'),
    ratioBtnEl: requireEl('canvas-ratio-btn') as HTMLButtonElement,
    bgBtnEl: requireEl('canvas-bg-btn') as HTMLButtonElement,
    coverBtnEl: requireEl('canvas-cover-btn') as HTMLButtonElement,
    popoverEl: requireEl('canvas-tools-popover'),
    onBeforeOpen: () => {
      previewSettings.close();
      exportPopover.close();
      stickyNotes.closeDrawer();
    },
    onSetCanvasAspect: (width, height) => {
      wsClient.send({ type: 'set_canvas_aspect', width, height });
    },
  });

  const safeAreaOverlay = new SafeAreaOverlayController({
    groupEl: requireEl('canvas-view-tools'),
    btnEl: requireEl('safe-area-btn') as HTMLButtonElement,
    svgEl: requireEl('safe-area-svg') as unknown as SVGSVGElement,
    getVideoRectCss: () => renderer.getVideoRectCss(),
  });

  const exportPopover = new ExportPopoverController({
    btnEl: requireEl('export-btn') as HTMLButtonElement,
    popoverEl: requireEl('export-popover'),
    onBeforeOpen: () => {
      previewSettings.close();
      canvasTools.close();
      stickyNotes.closeDrawer();
    },
    onBrowseSavePath: (opts) => {
      wsClient.send({ type: 'browse_save_path', ...opts });
    },
    onStartExport: (payload) => {
      wsClient.send({ type: 'start_export', ...payload });
    },
    onCancelExport: () => {
      wsClient.send({ type: 'cancel_export' });
    },
  });

  const draftViewer = new DraftViewerModal({
    triggerBtn: requireEl('draft-badge') as HTMLButtonElement,
    modalEl: requireEl('draft-viewer-modal'),
    onBeforeOpen: () => {
      previewSettings.close();
      canvasTools.close();
      exportPopover.close();
      stickyNotes.closeDrawer();
    },
    onRequestDraftJson: () => {
      wsClient.send({ type: 'get_draft_json' });
    },
  });

  const langSelect = document.getElementById('lang-select') as HTMLSelectElement | null;
  if (langSelect) {
    langSelect.innerHTML = SUPPORTED_LOCALES.map(
      (l) => `<option value="${l.id}">${l.label}</option>`,
    ).join('');
    langSelect.addEventListener('change', () => {
      setLocale(langSelect.value as Locale);
    });
  }
  const applyAllLocaleStrings = (): void => {
    const m = msg();
    const loc = getLocale();
    document.documentElement.lang = loc;
    document.documentElement.dir = isRtlLocale(loc) ? 'rtl' : 'ltr';
    if (langSelect) {
      langSelect.value = loc;
      langSelect.title = m.langToggleTitle;
    }
    const emptyTitle = document.querySelector('#empty-state .empty-title');
    if (emptyTitle) emptyTitle.textContent = m.emptyTitle;
    const emptySubtitle = document.querySelector('#empty-state .empty-subtitle');
    if (emptySubtitle) emptySubtitle.innerHTML = m.emptySubtitle;
    const emptyInput = document.getElementById('empty-path-input') as HTMLInputElement | null;
    if (emptyInput) emptyInput.placeholder = m.emptyPlaceholder;
    const emptyBtn = document.getElementById('empty-load-btn');
    if (emptyBtn) emptyBtn.textContent = m.loadBtn;

    controls.refreshLocale();
    previewSettings.refreshLocale();
    canvasTools.refreshLocale();
    safeAreaOverlay.refreshLocale();
    exportPopover.refreshLocale();
    draftViewer.refreshLocale();
    stickyNotes.refreshLocale();
    agentStatus.refreshLocale();
    timelinePanel.refreshLocale();
  };

  onLocaleChange(applyAllLocaleStrings);
  applyAllLocaleStrings();

  renderer.setOnLayoutChange(() => {
    stickyNotes.reposition();
    hoverBounds.reposition();
    safeAreaOverlay.reposition();
  });

  void bridge.init();

  // Auto-disconnect WS when the preview iframe is hidden/collapsed (e.g. AGY caches closed tabs)
  // so yacut preview-server can immediately suspend audio/GPU and exit after idle timeout.
  let hideDisconnectTimer: number | null = null;
  let disconnectedByHide = false;

  const isViewVisible = (): boolean => {
    if (document.hidden) return false;
    const rect = document.documentElement.getBoundingClientRect();
    return rect.width > 1 && rect.height > 1;
  };

  const handleVisibilityOrSize = (): void => {
    if (isViewVisible()) {
      if (hideDisconnectTimer !== null) {
        window.clearTimeout(hideDisconnectTimer);
        hideDisconnectTimer = null;
      }
      if (disconnectedByHide) {
        disconnectedByHide = false;
        void bridge.refreshConnection();
      }
    } else if (hideDisconnectTimer === null && !disconnectedByHide) {
      hideDisconnectTimer = window.setTimeout(() => {
        hideDisconnectTimer = null;
        if (!isViewVisible()) {
          disconnectedByHide = true;
          if (wsClient.isOpen()) {
            wsClient.send({ type: 'pause' });
          }
          wsClient.disconnect();
        }
      }, 1500);
    }
  };

  document.addEventListener('visibilitychange', handleVisibilityOrSize);
  const rootResizeObserver = new ResizeObserver(handleVisibilityOrSize);
  rootResizeObserver.observe(document.documentElement);

  window.addEventListener('pagehide', () => {
    wsClient.disconnect();
  });

  window.addEventListener('beforeunload', () => {
    rootResizeObserver.disconnect();
    playheadClock.dispose();
    hoverBounds.dispose();
    timelinePanel.dispose();
    wsClient.disconnect();
    renderer.dispose();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
