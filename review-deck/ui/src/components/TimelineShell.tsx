import { ChevronUp } from 'lucide-react';
import { type ReactNode, type Ref, useEffect, useImperativeHandle, useRef } from 'react';
import { msg } from '../i18n';
import { getDeckRuntime } from '../runtime/deck_runtime';
import type { ReviewStickyNote, TimelineNoteTarget } from '../sticky_notes_types';
import { selectHasPlayableDraft, useDeckStore } from '../store/deck_store';
import { type HoveredTimelineClip, TimelinePanelController } from '../timeline_panel';

export interface TimelineShellHandle {
  highlightNote: (note: ReviewStickyNote | null) => void;
  setEditingNote: (noteId: string | null) => void;
  selectTarget: (target?: TimelineNoteTarget) => void;
  clearSelection: () => void;
  getNoteAnchorClientX: (note: ReviewStickyNote) => number | null;
  setExpanded: (expanded: boolean) => void;
}

export interface TimelineShellProps {
  ref?: Ref<TimelineShellHandle>;
  children?: ReactNode;
  onSelectObjectForNote?: (
    target: TimelineNoteTarget,
    ptsNs: number,
    anchorClientX?: number,
  ) => void;
  onEditNote?: (note: ReviewStickyNote) => void;
  onHoverClip?: (clip: HoveredTimelineClip | null) => void;
}

export function TimelineShell({
  ref,
  children,
  onSelectObjectForNote,
  onEditNote,
  onHoverClip,
}: TimelineShellProps) {
  const hasPlayableDraft = useDeckStore(selectHasPlayableDraft);
  const locale = useDeckStore((s) => s.locale);

  const shellRef = useRef<HTMLDivElement | null>(null);
  const resizeHandleRef = useRef<HTMLDivElement | null>(null);
  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);
  const labelsRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const rulerBottomRef = useRef<HTMLDivElement | null>(null);
  const tracksRef = useRef<HTMLDivElement | null>(null);
  const playheadRef = useRef<HTMLDivElement | null>(null);

  const controllerRef = useRef<TimelinePanelController | null>(null);

  const callbacksRef = useRef({
    onSelectObjectForNote,
    onEditNote,
    onHoverClip,
  });
  callbacksRef.current = {
    onSelectObjectForNote,
    onEditNote,
    onHoverClip,
  };

  useImperativeHandle(
    ref,
    () => ({
      highlightNote: (note) => {
        controllerRef.current?.highlightNote(note);
      },
      setEditingNote: (noteId) => {
        controllerRef.current?.setEditingNote(noteId);
      },
      selectTarget: (target) => {
        controllerRef.current?.selectTarget(target);
      },
      clearSelection: () => {
        controllerRef.current?.clearSelection();
      },
      getNoteAnchorClientX: (note) => controllerRef.current?.getNoteAnchorClientX(note) ?? null,
      setExpanded: (expanded) => {
        controllerRef.current?.setExpanded(expanded);
      },
    }),
    [],
  );

  // Mount high-performance imperative TimelinePanelController once
  useEffect(() => {
    const footerEl = shellRef.current;
    const toggleBtn = toggleBtnRef.current;
    const labelsEl = labelsRef.current;
    const scrollEl = scrollRef.current;
    const contentEl = contentRef.current;
    const rulerEl = rulerRef.current;
    const rulerBottomEl = rulerBottomRef.current;
    const tracksEl = tracksRef.current;
    const playheadEl = playheadRef.current;

    if (
      !footerEl ||
      !toggleBtn ||
      !labelsEl ||
      !scrollEl ||
      !contentEl ||
      !rulerEl ||
      !rulerBottomEl ||
      !tracksEl ||
      !playheadEl
    ) {
      return;
    }

    const runtime = getDeckRuntime();
    const controller = new TimelinePanelController({
      clock: runtime.clock,
      footerEl,
      toggleBtn,
      resizeHandleEl: resizeHandleRef.current,
      labelsEl,
      scrollEl,
      contentEl,
      rulerEl,
      rulerBottomEl,
      tracksEl,
      playheadEl,
      getOriginAndToken: () => runtime.getHttpOriginAndToken(),
      onScrubBegin: () => runtime.scrubBegin(),
      onScrubTo: (ptsNs) => runtime.scrubTo(ptsNs),
      onScrubEnd: (ptsNs) => runtime.scrubEnd(ptsNs),
      onSeekTo: (ptsNs) => runtime.seek(ptsNs),
      onSelectObjectForNote: (target, ptsNs, anchorClientX) => {
        callbacksRef.current.onSelectObjectForNote?.(target, ptsNs, anchorClientX);
      },
      onEditNote: (note) => {
        callbacksRef.current.onEditNote?.(note);
      },
      onHoverClip: (clip) => {
        callbacksRef.current.onHoverClip?.(clip);
      },
    });
    controllerRef.current = controller;

    // Initial sync with store
    const initial = useDeckStore.getState();
    controller.setLoaded(selectHasPlayableDraft(initial));
    if (initial.notes.length > 0) {
      controller.setReviewNotes(initial.notes);
    }
    controller.refreshLocale();

    const unsubTimeline = runtime.on('timeline', (tlMsg) => {
      controller.setTimeline(tlMsg);
      if (controller.needsSidecarDraftMeta()) {
        runtime.requestDraftJson();
      }
    });

    const unsubDraftJson = runtime.on('draftJson', (res) => {
      controller.applyDraftJson(res);
    });

    let prevNotesRef = initial.notes;
    const unsubStore = useDeckStore.subscribe((state) => {
      if (state.notes !== prevNotesRef) {
        prevNotesRef = state.notes;
        controller.setReviewNotes(state.notes);
      }
    });

    return () => {
      unsubTimeline();
      unsubDraftJson();
      unsubStore();
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  // Sync loaded state with hasPlayableDraft
  useEffect(() => {
    controllerRef.current?.setLoaded(hasPlayableDraft);
  }, [hasPlayableDraft]);

  // Refresh locale strings on language switch
  useEffect(() => {
    void locale;
    controllerRef.current?.refreshLocale();
  }, [locale]);

  const m = msg();

  return (
    <div
      ref={shellRef}
      data-expanded="false"
      hidden={!hasPlayableDraft}
      className="controls relative flex shrink-0 flex-col bg-bg-secondary"
    >
      <div id="tl-resize-handle" ref={resizeHandleRef} className="tl-resize-handle" />
      <div className="tl-curtain-handle-row">
        <button
          id="timeline-toggle-btn"
          ref={toggleBtnRef}
          type="button"
          disabled={!hasPlayableDraft}
          aria-expanded="false"
          title={m.curtainTitle}
          className="tl-curtain-btn"
        >
          <ChevronUp className="tl-toggle-chevron h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <section
        id="timeline-panel"
        aria-label="Multi-track timeline"
        className="timeline-panel mx-2.5"
      >
        <div className="timeline-body">
          <div className="timeline-grid">
            <div id="tl-labels" ref={labelsRef} className="tl-labels" />
            <div id="tl-scroll" ref={scrollRef} className="tl-scroll">
              <div id="tl-content" ref={contentRef} className="tl-content">
                <div id="tl-ruler" ref={rulerRef} className="tl-ruler" />
                <div id="tl-tracks" ref={tracksRef} className="tl-tracks" />
                <div
                  id="tl-ruler-bottom"
                  ref={rulerBottomRef}
                  className="tl-ruler-bottom"
                  aria-hidden="true"
                />
                <div id="tl-playhead" ref={playheadRef} className="tl-playhead" aria-hidden="true">
                  <div className="tl-playhead-head" />
                  <div className="tl-playhead-line" />
                  <div className="tl-playhead-foot" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {children}
    </div>
  );
}
