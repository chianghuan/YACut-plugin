import './style.css';
import { CanvasRenderer } from './canvas_renderer';
import { PreviewControls } from './controls';
import { HostBridge } from './host_bridge';
import type { PreviewConnectionInfo, PreviewStateMessage } from './protocol';
import { StickyNotesController, formatNotesForAgent } from './sticky_notes';
import { PreviewWsClient } from './ws_client';

function bootstrap(): void {
  const canvas = document.getElementById('preview-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('Missing #preview-canvas');
  }

  const renderer = new CanvasRenderer(canvas);
  let lastState: PreviewStateMessage | null = null;
  let pendingDraftToLoad: { draftPath: string; resourceRoot?: string } | null = null;

  const controls = new PreviewControls({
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
    onLoadPath: (draftPath) => {
      if (wsClient.isOpen()) {
        wsClient.send({ type: 'load', draft_path: draftPath });
      } else {
        pendingDraftToLoad = { draftPath };
      }
    },
  });

  const wsClient = new PreviewWsClient({
    onState: (state) => {
      lastState = state;
      controls.applyState(state);
      stickyNotes.syncTimeline();
      if (!state.loaded) {
        renderer.clear();
        stickyNotes.reposition();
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
        pendingDraftToLoad = null;
        stickyNotes.reposition();
      }
    },
    onFrame: (frame) => {
      renderer.enqueueFrame(frame);
      controls.applyFramePts(frame.ptsNs, frame.state);
    },
    onConnectionChange: (status, detail) => {
      controls.setConnectionStatus(status, detail);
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
      const alreadyLoadedSame =
        lastState?.loaded && lastState.draft_path === info.draftPath;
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
    stageEl: document.getElementById('stage')!,
    layerEl: document.getElementById('sticky-layer')!,
    svgEl: document.getElementById('sticky-svg') as unknown as SVGSVGElement,
    scrubberMarkersEl: document.getElementById('scrubber-markers')!,
    notesToggleBtn: document.getElementById('notes-toggle-btn') as HTMLButtonElement,
    notesDrawerEl: document.getElementById('notes-drawer')!,
    applyNowBtn: document.getElementById('apply-now-btn') as HTMLButtonElement,
    toastEl: document.getElementById('toast-banner')!,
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
      wsClient.send({ type: 'seek', pts_ns: ptsNs });
    },
    onApplyNotes: async (notes, draftPath) => {
      const prompt = formatNotesForAgent(notes, draftPath);
      if (bridge.canSendMessage()) {
        const res = await bridge.sendUserMessage(prompt);
        if (res.ok) {
          return {
            sent: true,
            message: `已发送 ${notes.length} 条修改意见给 AGY，正在重新剪辑并加载草稿...`,
          };
        }
        return {
          sent: false,
          message: `发送失败：${res.error ?? '未知错误'}`,
        };
      }
      try {
        await navigator.clipboard.writeText(prompt);
        return {
          sent: false,
          message: `已复制 ${notes.length} 条修改意见到剪贴板（请在右侧预览面板打开以一键直发给 AGY）`,
        };
      } catch {
        return {
          sent: false,
          message: '当前视图不支持直发给 AGY，请在右侧预览面板打开后点击「马上修改」',
        };
      }
    },
  });

  renderer.setOnLayoutChange(() => {
    stickyNotes.reposition();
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
    wsClient.disconnect();
    renderer.dispose();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
