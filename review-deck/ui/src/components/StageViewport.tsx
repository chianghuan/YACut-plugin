import { type ReactNode, type Ref, useEffect, useImperativeHandle, useRef } from 'react';
import { CanvasRenderer } from '../canvas_renderer';
import { SafeAreaOverlayController } from '../canvas_tools';
import { HoverBoundsOverlayController } from '../hover_bounds_overlay';
import { getDeckRuntime } from '../runtime/deck_runtime';
import { StickyNotesController } from '../sticky_notes';
import type { ReviewStickyNote, TimelineNoteTarget } from '../sticky_notes_types';
import { selectHasPlayableDraft, useDeckStore } from '../store/deck_store';
import type { HoveredTimelineClip } from '../timeline_panel';

export interface StageViewportHandle {
  openEditNote: (note: ReviewStickyNote) => void;
  openTimelineNoteComposer: (
    target: TimelineNoteTarget,
    ptsNs: number,
    anchorClientX?: number,
  ) => void;
  setHoveredClip: (clip: HoveredTimelineClip | null) => void;
  toggleSafeArea: () => void;
  reposition: () => void;
}

export interface StageViewportProps {
  ref?: Ref<StageViewportHandle>;
  children?: ReactNode;
  onHoverNote?: (note: ReviewStickyNote | null) => void;
  onEditingNoteChange?: (noteId: string | null) => void;
  onEditTimelineTarget?: (target: TimelineNoteTarget | undefined) => void;
  getTimelineNoteAnchorClientX?: (note: ReviewStickyNote) => number | null;
  onPopoverClose?: () => void;
}

export function StageViewport({
  ref,
  children,
  onHoverNote,
  onEditingNoteChange,
  onEditTimelineTarget,
  getTimelineNoteAnchorClientX,
  onPopoverClose,
}: StageViewportProps) {
  const hasPlayableDraft = useDeckStore(selectHasPlayableDraft);
  const locale = useDeckStore((s) => s.locale);

  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const safeAreaSvgRef = useRef<SVGSVGElement | null>(null);
  const hoverBoundsSvgRef = useRef<SVGSVGElement | null>(null);
  const stickyLayerRef = useRef<HTMLDivElement | null>(null);
  const stickySvgRef = useRef<SVGSVGElement | null>(null);

  const stickyControllerRef = useRef<StickyNotesController | null>(null);
  const hoverBoundsRef = useRef<HoverBoundsOverlayController | null>(null);
  const safeAreaRef = useRef<SafeAreaOverlayController | null>(null);

  // Latest callback refs so imperative controllers never re-instantiate on prop updates
  const callbacksRef = useRef({
    onHoverNote,
    onEditingNoteChange,
    onEditTimelineTarget,
    getTimelineNoteAnchorClientX,
    onPopoverClose,
  });
  callbacksRef.current = {
    onHoverNote,
    onEditingNoteChange,
    onEditTimelineTarget,
    getTimelineNoteAnchorClientX,
    onPopoverClose,
  };

  useImperativeHandle(
    ref,
    () => ({
      openEditNote: (note) => {
        stickyControllerRef.current?.openEditNote(note);
      },
      openTimelineNoteComposer: (target, ptsNs, anchorClientX) => {
        stickyControllerRef.current?.openTimelineNoteComposer(target, ptsNs, anchorClientX);
      },
      setHoveredClip: (clip) => {
        hoverBoundsRef.current?.setHoveredClip(clip);
      },
      toggleSafeArea: () => {
        safeAreaRef.current?.toggle();
      },
      reposition: () => {
        stickyControllerRef.current?.reposition();
        hoverBoundsRef.current?.reposition();
        safeAreaRef.current?.reposition();
      },
    }),
    [],
  );

  // Mount imperative canvas renderer, hover bounds, safe area, and sticky notes once
  useEffect(() => {
    const stageEl = stageRef.current;
    const canvasEl = canvasRef.current;
    const safeAreaSvgEl = safeAreaSvgRef.current;
    const hoverBoundsSvgEl = hoverBoundsSvgRef.current;
    const stickyLayerEl = stickyLayerRef.current;
    const stickySvgEl = stickySvgRef.current;

    if (
      !stageEl ||
      !canvasEl ||
      !safeAreaSvgEl ||
      !hoverBoundsSvgEl ||
      !stickyLayerEl ||
      !stickySvgEl
    ) {
      return;
    }

    const runtime = getDeckRuntime();
    const renderer = new CanvasRenderer(canvasEl);

    const hoverBounds = new HoverBoundsOverlayController({
      svgEl: hoverBoundsSvgEl,
      getVideoRectCss: () => renderer.getVideoRectCss(),
      getPtsNs: () => runtime.clock.currentPtsNs,
      requestBounds: (req) => runtime.requestClipBounds(req),
    });
    hoverBoundsRef.current = hoverBounds;

    // Detached placeholder controls for SafeAreaOverlayController (React footer owns the real button)
    const dummySafeGroup = document.createElement('div');
    const dummySafeBtn = document.createElement('button');
    const safeArea = new SafeAreaOverlayController({
      groupEl: dummySafeGroup,
      btnEl: dummySafeBtn,
      svgEl: safeAreaSvgEl,
      getVideoRectCss: () => renderer.getVideoRectCss(),
    });
    safeAreaRef.current = safeArea;

    // Detached placeholders for UI chrome owned by React components (Topbar, NotesDrawer, Banners)
    const dummyScrubberMarkers = document.createElement('div');
    const dummyNotesToggleBtn = document.createElement('button');
    const dummyNotesDrawer = document.createElement('div');
    const dummyApplyNowBtn = document.createElement('button');
    const dummyToast = document.createElement('div');

    let syncingFromSticky = false;

    const stickyNotes = new StickyNotesController({
      stageEl,
      layerEl: stickyLayerEl,
      svgEl: stickySvgEl,
      scrubberMarkersEl: dummyScrubberMarkers,
      notesToggleBtn: dummyNotesToggleBtn,
      notesDrawerEl: dummyNotesDrawer,
      applyNowBtn: dummyApplyNowBtn,
      toastEl: dummyToast,
      getPreviewCanvas: () => canvasEl,
      getVideoRectCss: () => renderer.getVideoRectCss(),
      getPlaybackContext: () => {
        const s = useDeckStore.getState().serverState;
        const loaded = Boolean(s?.loaded && (s.duration_ns || 0) > 0);
        return {
          loaded,
          playing: s?.state === 'playing',
          ptsNs: runtime.clock.currentPtsNs,
          durationNs: s?.duration_ns ?? 0,
          draftPath: s?.draft_path ?? '',
        };
      },
      onPauseForNote: () => {
        runtime.pause();
      },
      onSeekTo: (ptsNs) => {
        runtime.seek(ptsNs);
      },
      onNotesChange: (notes) => {
        syncingFromSticky = true;
        try {
          runtime.syncReviewNotes(notes);
        } finally {
          syncingFromSticky = false;
        }
      },
      onHoverNote: (note) => {
        callbacksRef.current.onHoverNote?.(note);
      },
      onEditingNoteChange: (noteId) => {
        callbacksRef.current.onEditingNoteChange?.(noteId);
      },
      onEditTimelineTarget: (target) => {
        callbacksRef.current.onEditTimelineTarget?.(target);
      },
      getTimelineNoteAnchorClientX: (note) =>
        callbacksRef.current.getTimelineNoteAnchorClientX?.(note) ?? null,
      onDismissExternalPopovers: () => {
        const st = useDeckStore.getState();
        let dismissed = false;
        if (st.exportPopoverOpen) {
          st.setExportPopoverOpen(false);
          dismissed = true;
        }
        if (st.draftViewerOpen) {
          st.setDraftViewerOpen(false);
          dismissed = true;
        }
        if (st.notesDrawerOpen) {
          st.setNotesDrawerOpen(false);
          dismissed = true;
        }
        return dismissed;
      },
      onPopoverClose: () => {
        callbacksRef.current.onPopoverClose?.();
        hoverBounds.showHitTestResult(null);
      },
      onRequestHitTest: (req) => runtime.requestHitTest(req),
      onSaveAnnotationSnapshot: (req) => runtime.saveAnnotationSnapshot(req),
      onHitTestHighlight: (res) => hoverBounds.showHitTestResult(res),
      onApplyNotes: (notes, draftPath) => runtime.applyNotes(notes, draftPath),
    });
    stickyControllerRef.current = stickyNotes;

    // Initial sync with any store state already present before mount
    const initialState = useDeckStore.getState();
    if (initialState.serverState) {
      safeArea.applyState(initialState.serverState);
    }
    if (initialState.notes.length > 0) {
      stickyNotes.syncNotesFromServer(initialState.notes);
    }

    renderer.setOnLayoutChange(() => {
      stickyNotes.reposition();
      hoverBounds.reposition();
      safeArea.reposition();
    });

    let prevDraftPath = initialState.serverState?.draft_path ?? '';

    const unsubFrame = runtime.on('frame', (frame) => {
      renderer.enqueueFrame(frame);
    });

    const unsubState = runtime.on('state', (state) => {
      safeArea.applyState(state);
      stickyNotes.syncTimeline();
      if (!state.loaded) {
        hoverBounds.clearCache();
        renderer.clear();
        stickyNotes.reposition();
        safeArea.reposition();
      } else {
        if (state.draft_path !== prevDraftPath) {
          hoverBounds.clearCache();
        }
        stickyNotes.reposition();
      }
      prevDraftPath = state.draft_path;
    });

    const unsubTimeline = runtime.on('timeline', () => {
      hoverBounds.clearCache();
    });

    const unsubClipBounds = runtime.on('clipBounds', (res) => {
      hoverBounds.handleClipBounds(res);
    });

    const unsubHitTest = runtime.on('hitTestResult', (res) => {
      stickyNotes.handleHitTestResult(res);
    });

    const unsubSnapshot = runtime.on('annotationSnapshotSaved', (res) => {
      stickyNotes.handleAnnotationSnapshotSaved(res);
    });

    const unsubPts = runtime.clock.onPtsChange((ptsNs) => {
      hoverBounds.onPlayheadChange(ptsNs);
    });

    // Keep StickyNotesController in sync when notes change externally (e.g. server or NotesDrawer delete/clear)
    let prevNotesRef = initialState.notes;
    let prevConnStatus = initialState.connectionStatus;
    const unsubStore = useDeckStore.subscribe((state) => {
      if (state.notes !== prevNotesRef) {
        prevNotesRef = state.notes;
        if (!syncingFromSticky) {
          stickyNotes.syncNotesFromServer(state.notes);
        }
      }
      if (state.connectionStatus !== prevConnStatus) {
        prevConnStatus = state.connectionStatus;
        if (state.connectionStatus === 'disconnected') {
          hoverBounds.clearCache();
        }
      }
    });

    return () => {
      unsubFrame();
      unsubState();
      unsubTimeline();
      unsubClipBounds();
      unsubHitTest();
      unsubSnapshot();
      unsubPts();
      unsubStore();
      renderer.setOnLayoutChange(null);
      hoverBounds.dispose();
      renderer.dispose();
      stickyControllerRef.current = null;
      hoverBoundsRef.current = null;
      safeAreaRef.current = null;
    };
  }, []);

  // Refresh locale strings in imperative overlays when locale changes
  useEffect(() => {
    void locale;
    stickyControllerRef.current?.refreshLocale();
    safeAreaRef.current?.refreshLocale();
  }, [locale]);

  return (
    <main
      id="stage"
      ref={stageRef}
      className={hasPlayableDraft ? 'stage' : 'stage !cursor-default'}
    >
      <canvas id="preview-canvas" ref={canvasRef} className="preview-canvas" />
      <svg id="safe-area-svg" ref={safeAreaSvgRef} className="safe-area-svg" aria-hidden="true" />
      <svg
        id="hover-bounds-svg"
        ref={hoverBoundsSvgRef}
        className="hover-bounds-svg"
        aria-hidden="true"
      />
      <div
        id="sticky-layer"
        ref={stickyLayerRef}
        className="sticky-layer"
        hidden={!hasPlayableDraft}
      >
        <svg id="sticky-svg" ref={stickySvgRef} className="sticky-svg" aria-hidden="true" />
      </div>
      {children}
    </main>
  );
}
