import { Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { msg } from '../i18n';
import { getDeckRuntime } from '../runtime/deck_runtime';
import { formatPickedClipBadge } from '../sticky_notes_renderer';
import {
  formatTimelineTargetBadge,
  type ReviewStickyNote,
  shapeLabel,
} from '../sticky_notes_types';
import { selectHasPlayableDraft, useDeckStore } from '../store/deck_store';

export interface NotesDrawerProps {
  onEditNote?: (note: ReviewStickyNote) => void;
  onHoverNote?: (note: ReviewStickyNote | null) => void;
}

export function NotesDrawer({ onEditNote, onHoverNote }: NotesDrawerProps) {
  const open = useDeckStore((s) => s.notesDrawerOpen);
  const setOpen = useDeckStore((s) => s.setNotesDrawerOpen);
  const notes = useDeckStore((s) => s.notes);
  const hasPlayableDraft = useDeckStore(selectHasPlayableDraft);
  // Subscribe to locale so strings re-render on language switch
  useDeckStore((s) => s.locale);

  const [confirmingClear, setConfirmingClear] = useState(false);
  const drawerRef = useRef<HTMLElement | null>(null);

  // Reset confirmation when closed or emptied
  useEffect(() => {
    if (!open || notes.length === 0) {
      setConfirmingClear(false);
    }
  }, [open, notes.length]);

  // Close on Escape or outside pointerdown
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (ev: PointerEvent) => {
      const target = ev.target as HTMLElement | null;
      if (!target) return;
      if (drawerRef.current?.contains(target)) return;
      if (target.closest('#notes-toggle-btn, [data-notes-trigger]')) return;
      onHoverNote?.(null);
      setOpen(false);
    };

    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        onHoverNote?.(null);
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, setOpen, onHoverNote]);

  if (!open || !hasPlayableDraft) {
    return null;
  }

  const m = msg();
  const runtime = getDeckRuntime();

  const handleClose = () => {
    onHoverNote?.(null);
    setOpen(false);
  };

  const handleSelectNote = (note: ReviewStickyNote) => {
    onHoverNote?.(null);
    if (onEditNote) {
      setOpen(false);
      onEditNote(note);
    } else {
      runtime.seek(note.ptsNs);
    }
  };

  const handleSeekOnly = (note: ReviewStickyNote) => {
    runtime.seek(note.ptsNs);
  };

  const handleDeleteNote = (noteId: string) => {
    onHoverNote?.(null);
    const next = notes.filter((n) => n.id !== noteId);
    runtime.syncReviewNotes(next);
    if (next.length === 0) {
      setOpen(false);
    }
  };

  const handleConfirmClearAll = () => {
    onHoverNote?.(null);
    setConfirmingClear(false);
    runtime.syncReviewNotes([]);
    setOpen(false);
  };

  return (
    <section
      id="notes-drawer"
      ref={drawerRef}
      aria-label={m.notesHeader(notes.length)}
      className="absolute right-3 top-2.5 z-28 flex max-h-[280px] w-[min(480px,calc(100%-24px))] cursor-default flex-col overflow-hidden rounded-xl border border-border-primary bg-bg-secondary text-text-primary shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border-secondary px-3 py-2 text-xs font-semibold">
        <span className="truncate text-text-primary">{m.notesHeader(notes.length)}</span>

        <div className="flex shrink-0 items-center gap-1.5">
          {notes.length > 0 &&
            (confirmingClear ? (
              <>
                <span className="whitespace-nowrap text-[11px] font-medium text-danger-text">
                  {m.clearConfirmPrompt}
                </span>
                <button
                  type="button"
                  onClick={handleConfirmClearAll}
                  className="inline-flex h-6 cursor-pointer items-center rounded-md border border-red-600 bg-red-600 px-2 text-[11px] font-semibold text-white transition-colors hover:bg-red-500"
                >
                  {m.confirm}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingClear(false)}
                  className="inline-flex h-6 cursor-pointer items-center rounded-md border border-border-primary bg-bg-tertiary px-2 text-[11px] text-text-primary transition-colors hover:brightness-110"
                >
                  {m.cancel}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingClear(true)}
                className="inline-flex h-6 cursor-pointer items-center rounded-md border border-danger-border bg-danger-bg px-2 text-[11px] font-medium text-danger-text transition-colors hover:brightness-110"
              >
                {m.clearAll}
              </button>
            ))}

          <button
            type="button"
            onClick={handleClose}
            aria-label={m.close}
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-bg-tertiary hover:text-text-primary"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Notes List */}
      <ul className="m-0 flex list-none flex-col overflow-y-auto p-0">
        {notes.map((note, idx) => {
          const targetBadge =
            note.shape === 'timeline' && note.target
              ? formatTimelineTargetBadge(note.target)
              : null;
          const clipBadge =
            note.shape !== 'timeline' ? formatPickedClipBadge(note.track_id, note.clip_id) : '';

          return (
            <li
              key={note.id}
              className="flex items-center gap-1.5 border-b border-border-secondary px-3 py-2 transition-colors last:border-b-0 hover:bg-bg-tertiary"
            >
              <span className="shrink-0 text-xs font-bold text-amber-500">#{idx + 1}</span>
              <button
                type="button"
                onClick={() => handleSeekOnly(note)}
                onMouseEnter={() => onHoverNote?.(note)}
                onMouseLeave={() => onHoverNote?.(null)}
                title={note.timecode}
                className="shrink-0 cursor-pointer rounded border-0 bg-bg-primary/80 px-1.5 py-0.5 font-mono text-[10.5px] text-text-secondary transition-colors hover:text-accent"
              >
                {note.timecode}
              </button>
              <button
                type="button"
                onClick={() => handleSelectNote(note)}
                onMouseEnter={() => onHoverNote?.(note)}
                onMouseLeave={() => onHoverNote?.(null)}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-left text-xs text-text-primary"
              >
                <span className="shrink-0 rounded bg-bg-tertiary px-1.5 py-0.5 text-[10px] font-medium text-text-secondary">
                  {shapeLabel(note.shape)}
                </span>
                {targetBadge && (
                  <span
                    title={targetBadge}
                    className="max-w-[160px] shrink-0 truncate rounded border border-sky-400/35 bg-sky-400/12 px-1.5 py-0.5 font-mono text-[10px] text-sky-400"
                  >
                    {targetBadge}
                  </span>
                )}
                {clipBadge && (
                  <span title={clipBadge} className="notes-drawer-clip-badge">
                    {clipBadge}
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate text-text-primary">{note.text}</span>
              </button>

              <button
                type="button"
                onClick={() => handleDeleteNote(note.id)}
                onMouseEnter={() => onHoverNote?.(note)}
                onMouseLeave={() => onHoverNote?.(null)}
                aria-label={m.delete}
                title={m.delete}
                className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-tertiary transition-colors hover:bg-danger-bg hover:text-danger-text"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
