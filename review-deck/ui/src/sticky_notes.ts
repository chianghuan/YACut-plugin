import type { VideoRectCss } from './canvas_renderer';
import { msg } from './i18n';
import { clamp01 } from './lasso_geometry';
import { StageDrawGestureController } from './sticky_draw_gesture';
import {
  createStickyPopoverDom,
  positionStickyPopover,
  renderNotesDrawer,
  renderScrubberNoteMarkers,
  renderStickyPins,
  renderStickySvg,
} from './sticky_notes_renderer';
import {
  formatTimecode,
  parseServerNotes,
  type DraftPopoverState,
  type NormPoint,
  type ReviewStickyNote,
  type StickyNotesDeps,
  type TimelineNoteTarget,
} from './sticky_notes_types';

export {
  formatTimecode,
  formatTriggerPromptForAgent,
  shapeLabel,
  type AnnotationMode,
  type NormPoint,
  type NormRect,
  type NoteShape,
  type ReviewStickyNote,
  type StickyNotesDeps,
} from './sticky_notes_types';

export class StickyNotesController {
  private readonly deps: StickyNotesDeps;
  private readonly gesture: StageDrawGestureController;
  private notes: ReviewStickyNote[] = [];
  private nextId = 1;
  private popoverState: DraftPopoverState | null = null;
  private popoverEl: HTMLElement | null = null;
  private drawerOpen = false;
  private sending = false;
  private toastTimer: number | null = null;

  constructor(deps: StickyNotesDeps) {
    this.deps = deps;
    this.gesture = new StageDrawGestureController({
      stageEl: deps.stageEl,
      isLoaded: () => deps.getPlaybackContext().loaded,
      getPlaybackPtsAndPlaying: () => {
        const ctx = deps.getPlaybackContext();
        return { ptsNs: ctx.ptsNs, playing: ctx.playing };
      },
      toNormalized: (cx, cy) => this.clientPointToNormalized(cx, cy),
      onDismissOpenPanels: () => {
        let dismissed = false;
        if (this.popoverState) {
          this.closePopover();
          dismissed = true;
        }
        if (this.drawerOpen) {
          this.drawerOpen = false;
          this.setHoveredNote(null);
          this.renderDrawer();
          dismissed = true;
        }
        if (this.deps.onDismissExternalPopovers?.()) {
          dismissed = true;
        }
        return dismissed;
      },
      onBeforeStart: (wasPlaying) => {
        this.closePopover();
        if (wasPlaying) {
          this.deps.onPauseForNote();
        }
      },
      onActiveDrawChange: () => this.renderSvg(),
      onCompletePin: (ptsNs, timecode, pt) => {
        this.openPopover({
          mode: 'create',
          shape: 'pin',
          ptsNs,
          timecode,
          normX: pt.x,
          normY: pt.y,
          initialText: '',
        });
      },
      onCompleteRect: (ptsNs, timecode, rect) => {
        this.openPopover({
          mode: 'create',
          shape: 'rect',
          ptsNs,
          timecode,
          normX: rect.x1,
          normY: rect.y1,
          rect,
          initialText: '',
        });
      },
      onCompleteLasso: (ptsNs, timecode, bbox, contour) => {
        this.openPopover({
          mode: 'create',
          shape: 'lasso',
          ptsNs,
          timecode,
          normX: (bbox.x1 + bbox.x2) * 0.5,
          normY: bbox.y1,
          rect: bbox,
          contour,
          initialText: '',
        });
      },
    });
    this.bindUiEvents();
    this.renderAll();
  }

  public getNotes(): ReviewStickyNote[] {
    return [...this.notes];
  }

  public openEditNote(note: ReviewStickyNote): void {
    const latest = this.notes.find((n) => n.id === note.id) ?? note;
    this.drawerOpen = false;
    this.setHoveredNote(null);
    this.renderDrawer();
    this.openEditForNote(latest);
  }

  public openTimelineNoteComposer(target: TimelineNoteTarget, ptsNs: number): void {
    const ctx = this.deps.getPlaybackContext();
    if (!ctx.loaded) return;
    if (ctx.playing) {
      this.deps.onPauseForNote();
    }
    this.openPopover({
      mode: 'create',
      shape: 'timeline',
      ptsNs,
      timecode: formatTimecode(ptsNs),
      normX: 0.5,
      normY: 0.82,
      target,
      initialText: '',
    });
  }

  public reposition(): void {
    this.renderSvg();
    this.renderPins();
    if (this.popoverEl && this.popoverState) {
      const anchorX = this.popoverState.rect ? this.popoverState.rect.x2 : this.popoverState.normX;
      const anchorY = this.popoverState.rect ? this.popoverState.rect.y1 : this.popoverState.normY;
      this.positionPopover(this.popoverEl, anchorX, anchorY);
    }
  }

  public syncTimeline(): void {
    this.renderScrubberMarkers();
  }

  public syncNotesFromServer(rawNotes: unknown[]): void {
    this.notes = parseServerNotes(rawNotes, () => `note-${this.nextId++}`);
    if (this.notes.length === 0) {
      this.drawerOpen = false;
    }
    this.renderAll();
  }

  public refreshLocale(): void {
    this.renderAll();
  }

  public showToast(message: string): void {
    this.deps.toastEl.textContent = message;
    this.deps.toastEl.hidden = false;
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.deps.toastEl.hidden = true;
      this.toastTimer = null;
    }, 4500);
  }

  public closeDrawer(): void {
    if (!this.drawerOpen) return;
    this.drawerOpen = false;
    this.setHoveredNote(null);
    this.renderDrawer();
  }

  private bindUiEvents(): void {
    this.deps.notesToggleBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.drawerOpen = !this.drawerOpen;
      if (this.drawerOpen) {
        this.deps.onDismissExternalPopovers?.();
      } else {
        this.setHoveredNote(null);
      }
      this.renderDrawer();
    });

    document.addEventListener('pointerdown', (ev) => {
      if (!this.drawerOpen) return;
      const target = ev.target as Node | null;
      if (
        target &&
        (this.deps.notesDrawerEl.contains(target) || this.deps.notesToggleBtn.contains(target))
      ) {
        return;
      }
      this.closeDrawer();
    });

    this.deps.applyNowBtn.addEventListener('click', () => {
      void this.handleApplyNow();
    });

    window.addEventListener('keydown', (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return;
      if (this.gesture.cancel()) {
        ev.preventDefault();
      } else if (this.popoverState) {
        ev.preventDefault();
        this.closePopover();
      } else if (this.drawerOpen) {
        ev.preventDefault();
        this.drawerOpen = false;
        this.setHoveredNote(null);
        this.renderDrawer();
      }
    });
  }

  private openEditForNote(note: ReviewStickyNote): void {
    const ctx = this.deps.getPlaybackContext();
    if (ctx.playing) {
      this.deps.onPauseForNote();
    }
    this.deps.onSeekTo(note.ptsNs);
    this.deps.onEditTimelineTarget?.(note.target);
    this.openPopover({
      mode: 'edit',
      noteId: note.id,
      shape: note.shape,
      ptsNs: note.ptsNs,
      timecode: note.timecode,
      normX: note.normX,
      normY: note.normY,
      rect: note.rect,
      contour: note.contour,
      target: note.target,
      initialText: note.text,
    });
  }

  private setHoveredNote(note: ReviewStickyNote | null): void {
    this.deps.layerEl
      .querySelectorAll('.sticky-pin.is-highlighted')
      .forEach((el) => el.classList.remove('is-highlighted'));
    this.deps.svgEl
      .querySelectorAll('.sticky-shape.is-highlighted')
      .forEach((el) => el.classList.remove('is-highlighted'));

    if (note) {
      const escaped = CSS.escape(note.id);
      this.deps.layerEl
        .querySelector(`.sticky-pin[data-note-id="${escaped}"]`)
        ?.classList.add('is-highlighted');
      this.deps.svgEl
        .querySelector(`.sticky-shape[data-note-id="${escaped}"]`)
        ?.classList.add('is-highlighted');
    }
    this.deps.onHoverNote?.(note);
  }

  private getAnchorRect(): VideoRectCss {
    const videoRect = this.deps.getVideoRectCss();
    if (videoRect && videoRect.width > 10 && videoRect.height > 10) {
      return videoRect;
    }
    const stageRect = this.deps.stageEl.getBoundingClientRect();
    return { x: 0, y: 0, width: stageRect.width, height: stageRect.height };
  }

  private clientPointToNormalized(clientX: number, clientY: number): NormPoint {
    const stageRect = this.deps.stageEl.getBoundingClientRect();
    const localX = clientX - stageRect.left;
    const localY = clientY - stageRect.top;
    const anchor = this.getAnchorRect();

    return {
      x: anchor.width > 0 ? clamp01((localX - anchor.x) / anchor.width) : 0.5,
      y: anchor.height > 0 ? clamp01((localY - anchor.y) / anchor.height) : 0.5,
    };
  }

  private readonly normalizedToStagePx = (
    normX: number,
    normY: number,
  ): { x: number; y: number } => {
    const anchor = this.getAnchorRect();
    return {
      x: anchor.x + normX * anchor.width,
      y: anchor.y + normY * anchor.height,
    };
  };

  private openPopover(state: DraftPopoverState): void {
    this.closePopover();
    this.popoverState = state;

    const noteNumber =
      state.mode === 'edit' && state.noteId
        ? Math.max(1, this.notes.findIndex((n) => n.id === state.noteId) + 1)
        : this.notes.length + 1;

    const { pop, textarea } = createStickyPopoverDom({
      state,
      noteNumber,
      onSave: (text) => {
        if (state.mode === 'edit' && state.noteId) {
          const existing = this.notes.find((n) => n.id === state.noteId);
          if (existing) {
            existing.text = text;
          }
        } else {
          this.notes.push({
            id: `note-${this.nextId++}`,
            shape: state.shape,
            ptsNs: state.ptsNs,
            timecode: state.timecode,
            normX: state.normX,
            normY: state.normY,
            rect: state.rect,
            contour: state.contour,
            target: state.target,
            text,
          });
        }
        this.closePopover();
        this.notifyNotesChanged();
        this.renderAll();
      },
      onCancel: () => this.closePopover(),
      onDelete: () => {
        if (state.noteId) {
          this.notes = this.notes.filter((n) => n.id !== state.noteId);
        }
        this.closePopover();
        this.notifyNotesChanged();
        this.renderAll();
      },
    });

    this.deps.layerEl.appendChild(pop);
    this.popoverEl = pop;
    const anchorX = state.rect ? state.rect.x2 : state.normX;
    const anchorY = state.rect ? state.rect.y1 : state.normY;
    this.positionPopover(pop, anchorX, anchorY);
    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    this.deps.onEditingNoteChange?.(state.mode === 'edit' ? (state.noteId ?? null) : null);
    this.renderSvg();
    this.renderPins();
  }

  private positionPopover(pop: HTMLElement, normX: number, normY: number): void {
    positionStickyPopover(
      pop,
      this.deps.stageEl.getBoundingClientRect(),
      this.normalizedToStagePx(normX, normY),
    );
  }

  private closePopover(): void {
    const hadPopover = this.popoverEl !== null || this.popoverState !== null;
    if (this.popoverEl) {
      this.popoverEl.remove();
      this.popoverEl = null;
    }
    this.popoverState = null;
    if (hadPopover) {
      this.deps.onEditingNoteChange?.(null);
      this.deps.onPopoverClose?.();
    }
    this.renderSvg();
    this.renderPins();
  }

  private notifyNotesChanged(): void {
    this.deps.onNotesChange?.([...this.notes]);
  }

  private renderAll(): void {
    this.renderSvg();
    this.renderPins();
    this.renderScrubberMarkers();
    this.renderButtons();
    this.renderDrawer();
  }

  private renderSvg(): void {
    renderStickySvg({
      svgEl: this.deps.svgEl,
      loaded: this.deps.getPlaybackContext().loaded,
      notes: this.notes,
      popoverState: this.popoverState,
      activeDraw: this.gesture.currentDraw,
      toStagePx: this.normalizedToStagePx,
      onEditNote: (note) => this.openEditForNote(note),
    });
  }

  private renderPins(): void {
    renderStickyPins({
      layerEl: this.deps.layerEl,
      loaded: this.deps.getPlaybackContext().loaded,
      notes: this.notes,
      editingNoteId: this.popoverState?.mode === 'edit' ? this.popoverState.noteId : undefined,
      toStagePx: this.normalizedToStagePx,
      onEditNote: (note) => this.openEditForNote(note),
    });
  }

  private renderScrubberMarkers(): void {
    renderScrubberNoteMarkers({
      scrubberMarkersEl: this.deps.scrubberMarkersEl,
      durationNs: this.deps.getPlaybackContext().durationNs,
      notes: this.notes,
    });
  }

  private renderButtons(): void {
    const m = msg();
    const count = this.notes.length;
    const baseLabel = m.notesCount(count).replace(/\s*\(\d+\)\s*$/, '').trim() || m.notesCount(count);
    this.deps.notesToggleBtn.hidden = false;
    this.deps.notesToggleBtn.disabled = count === 0;
    this.deps.notesToggleBtn.classList.toggle('has-notes', count > 0);
    if (count > 0) {
      this.deps.notesToggleBtn.innerHTML = `<span>${baseLabel}</span><span class="notes-badge-count">${count}</span>`;
    } else {
      this.deps.notesToggleBtn.textContent = baseLabel;
    }
    this.deps.applyNowBtn.disabled = count === 0 || this.sending;
    this.deps.applyNowBtn.title = m.applyNowTitle;
    this.deps.applyNowBtn.textContent = this.sending
      ? m.applyNowSending
      : `✨ ${m.applyNow}`;
  }

  private renderDrawer(): void {
    renderNotesDrawer({
      notesDrawerEl: this.deps.notesDrawerEl,
      drawerOpen: this.drawerOpen,
      notes: this.notes,
      onCloseDrawer: () => this.closeDrawer(),
      onClearAll: () => {
        this.notes = [];
        this.drawerOpen = false;
        this.setHoveredNote(null);
        this.closePopover();
        this.notifyNotesChanged();
        this.renderAll();
      },
      onSelectNote: (note) => this.openEditNote(note),
      onHoverNote: (note) => this.setHoveredNote(note),
      onDeleteNote: (noteId) => {
        this.setHoveredNote(null);
        this.notes = this.notes.filter((n) => n.id !== noteId);
        if (this.notes.length === 0) {
          this.drawerOpen = false;
        }
        this.notifyNotesChanged();
        this.renderAll();
      },
    });
  }

  private async handleApplyNow(): Promise<void> {
    if (this.notes.length === 0 || this.sending) return;
    this.closePopover();
    this.drawerOpen = false;
    this.setHoveredNote(null);
    this.sending = true;
    this.renderAll();

    const snapshot = [...this.notes];
    this.notifyNotesChanged();
    const { draftPath } = this.deps.getPlaybackContext();
    try {
      const result = await this.deps.onApplyNotes(snapshot, draftPath);
      this.showToast(result.message);
    } finally {
      this.sending = false;
      this.renderAll();
    }
  }
}
