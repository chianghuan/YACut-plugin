import { useCallback, useEffect, useRef, useState } from 'react';
import { Banners } from './components/Banners';
import { BlankDraftGuide } from './components/BlankDraftGuide';
import { DraftViewerModal } from './components/DraftViewerModal';
import { EmptyHomeOverlay } from './components/EmptyHomeOverlay';
import { ExportPopover } from './components/ExportPopover';
import { HistoryDrawer } from './components/HistoryDrawer';
import { NotesDrawer } from './components/NotesDrawer';
import { PlaybackFooter } from './components/PlaybackFooter';
import { StageViewport, type StageViewportHandle } from './components/StageViewport';
import { TimelineShell, type TimelineShellHandle } from './components/TimelineShell';
import { Topbar } from './components/Topbar';
import { isRtlLocale } from './i18n';
import { getDeckRuntime } from './runtime/deck_runtime';
import type { ReviewStickyNote, TimelineNoteTarget } from './sticky_notes_types';
import { selectHasPlayableDraft, useDeckStore } from './store/deck_store';
import type { HoveredTimelineClip } from './timeline_panel';

export function App() {
  const locale = useDeckStore((s) => s.locale);
  const hasPlayableDraft = useDeckStore(selectHasPlayableDraft);

  const stageRef = useRef<StageViewportHandle | null>(null);
  const timelineRef = useRef<TimelineShellHandle | null>(null);
  const [safeAreaEnabled, setSafeAreaEnabled] = useState(false);

  // Initialize shared runtime (HostBridge + WS client + clock + visibility lifecycle)
  useEffect(() => {
    const runtime = getDeckRuntime();
    void runtime.init();
    return () => {
      runtime.dispose();
    };
  }, []);

  // Keep <html lang dir> synced with selected locale
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = isRtlLocale(locale) ? 'rtl' : 'ltr';
  }, [locale]);

  const handleHoverNote = useCallback((note: ReviewStickyNote | null) => {
    timelineRef.current?.highlightNote(note);
  }, []);

  const handleEditingNoteChange = useCallback((noteId: string | null) => {
    timelineRef.current?.setEditingNote(noteId);
  }, []);

  const handleEditTimelineTarget = useCallback((target: TimelineNoteTarget | undefined) => {
    if (target) {
      timelineRef.current?.selectTarget(target);
    } else {
      timelineRef.current?.clearSelection();
    }
  }, []);

  const handleGetTimelineNoteAnchorClientX = useCallback((note: ReviewStickyNote) => {
    return timelineRef.current?.getNoteAnchorClientX(note) ?? null;
  }, []);

  const handlePopoverClose = useCallback(() => {
    useDeckStore.getState().setExportPopoverOpen(false);
  }, []);

  const handleEditNote = useCallback((note: ReviewStickyNote) => {
    stageRef.current?.openEditNote(note);
  }, []);

  const handleSelectObjectForNote = useCallback(
    (target: TimelineNoteTarget, ptsNs: number, anchorClientX?: number) => {
      stageRef.current?.openTimelineNoteComposer(target, ptsNs, anchorClientX);
    },
    [],
  );

  const handleHoverClip = useCallback((clip: HoveredTimelineClip | null) => {
    stageRef.current?.setHoveredClip(clip);
  }, []);

  const handleToggleSafeArea = useCallback(() => {
    stageRef.current?.toggleSafeArea();
    setSafeAreaEnabled((prev) => !prev);
  }, []);

  return (
    <div
      id="app"
      className={[
        'preview-shell flex h-screen w-screen flex-col overflow-hidden bg-bg-primary text-text-primary',
        hasPlayableDraft ? '' : 'is-empty',
      ].join(' ')}
    >
      <Topbar exportPopoverSlot={<ExportPopover />} />

      <StageViewport
        ref={stageRef}
        onHoverNote={handleHoverNote}
        onEditingNoteChange={handleEditingNoteChange}
        onEditTimelineTarget={handleEditTimelineTarget}
        getTimelineNoteAnchorClientX={handleGetTimelineNoteAnchorClientX}
        onPopoverClose={handlePopoverClose}
      >
        <HistoryDrawer />
        <NotesDrawer onEditNote={handleEditNote} onHoverNote={handleHoverNote} />
        <Banners />
        <BlankDraftGuide />
        <EmptyHomeOverlay />
      </StageViewport>

      <TimelineShell
        ref={timelineRef}
        onSelectObjectForNote={handleSelectObjectForNote}
        onEditNote={handleEditNote}
        onHoverClip={handleHoverClip}
      >
        <PlaybackFooter
          embeddedInTimelineShell
          safeAreaEnabled={safeAreaEnabled}
          onToggleSafeArea={handleToggleSafeArea}
        />
      </TimelineShell>

      <DraftViewerModal />
    </div>
  );
}
