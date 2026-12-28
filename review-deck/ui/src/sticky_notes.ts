import type { VideoRectCss } from './canvas_renderer';
import { clamp01, computeBoundingBox, normalizeRect, smoothClosedLasso } from './lasso_geometry';
import {
  createStickyPopoverDom,
  isIgnoredStageTarget,
  positionStickyPopover,
  renderNotesDrawer,
  renderScrubberNoteMarkers,
  renderStickyPins,
  renderStickySvg,
} from './sticky_notes_renderer';
import {
  formatTimecode,
  parseServerNotes,
  type ActiveDrawState,
  type DraftPopoverState,
  type NormPoint,
  type ReviewStickyNote,
  type StickyNotesDeps,
} from './sticky_notes_types';

export {
  formatNotesForAgent,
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
  private notes: ReviewStickyNote[] = [];
  private nextId = 1;
  private popoverState: DraftPopoverState | null = null;
  private popoverEl: HTMLElement | null = null;
  private activeDraw: ActiveDrawState | null = null;
  private drawerOpen = false;
  private sending = false;
  private toastTimer: number | null = null;

  constructor(deps: StickyNotesDeps) {
    this.deps = deps;
    this.bindEvents();
    this.renderAll();
  }

  private bindEvents(): void {
    // Allow right-button drag to draw a rectangle cleanly without browser context menu.
    this.deps.stageEl.addEventListener('contextmenu', (ev: MouseEvent) => {
      if (this.deps.getPlaybackContext().loaded && !isIgnoredStageTarget(ev.target)) {
        ev.preventDefault();
      }
    });

    // Direct mouse gestures (zero mode buttons):
    // - Left click (< 8px drag) -> pin
    // - Left drag -> freehand lasso (auto-smoothed into closed curve)
    // - Shift+Left drag OR Right drag -> rectangle box
    this.deps.stageEl.addEventListener('pointerdown', (ev: PointerEvent) => {
      const isLeft = ev.button === 0;
      const isRight = ev.button === 2;
      if ((!isLeft && !isRight) || isIgnoredStageTarget(ev.target)) return;
      const ctx = this.deps.getPlaybackContext();
      if (!ctx.loaded) return;

      ev.preventDefault();
      this.closePopover();
      if (ctx.playing) {
        this.deps.onPauseForNote();
      }

      const start = this.clientPointToNormalized(ev.clientX, ev.clientY);
      const shape: 'rect' | 'lasso' = isRight || ev.shiftKey ? 'rect' : 'lasso';
      this.activeDraw = {
        pointerId: ev.pointerId,
        shape,
        startedDragging: false,
        startClientX: ev.clientX,
        startClientY: ev.clientY,
        ptsNs: ctx.ptsNs,
        timecode: formatTimecode(ctx.ptsNs),
        start,
        current: start,
        rawPoints: [start],
      };
      try {
        this.deps.stageEl.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore if capture unsupported.
      }
    });

    this.deps.stageEl.addEventListener('pointermove', (ev: PointerEvent) => {
      if (!this.activeDraw || ev.pointerId !== this.activeDraw.pointerId) return;
      if (!this.activeDraw.startedDragging) {
        const movePx = Math.hypot(
          ev.clientX - this.activeDraw.startClientX,
          ev.clientY - this.activeDraw.startClientY,
        );
        if (movePx < 8) return;
        this.activeDraw.startedDragging = true;
      }

      const pt = this.clientPointToNormalized(ev.clientX, ev.clientY);
      this.activeDraw.current = pt;
      if (this.activeDraw.shape === 'lasso') {
        const last = this.activeDraw.rawPoints[this.activeDraw.rawPoints.length - 1];
        if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 0.004) {
          this.activeDraw.rawPoints.push(pt);
        }
      }
      this.renderSvg();
    });

    const finishDraw = (ev: PointerEvent) => {
      if (!this.activeDraw || ev.pointerId !== this.activeDraw.pointerId) return;
      const draw = this.activeDraw;
      this.activeDraw = null;
      try {
        if (this.deps.stageEl.hasPointerCapture(ev.pointerId)) {
          this.deps.stageEl.releasePointerCapture(ev.pointerId);
        }
      } catch {
        // Ignore.
      }

      const endPt = this.clientPointToNormalized(ev.clientX, ev.clientY);
      draw.current = endPt;

      if (!draw.startedDragging) {
        this.openPinPopover(draw.ptsNs, draw.timecode, endPt);
        return;
      }

      if (draw.shape === 'rect') {
        const rect = normalizeRect(draw.start, endPt);
        if (rect.x2 - rect.x1 < 0.015 && rect.y2 - rect.y1 < 0.015) {
          this.openPinPopover(draw.ptsNs, draw.timecode, endPt);
          return;
        }
        this.openPopover({
          mode: 'create',
          shape: 'rect',
          ptsNs: draw.ptsNs,
          timecode: draw.timecode,
          normX: rect.x1,
          normY: rect.y1,
          rect,
          initialText: '',
        });
        return;
      }

      // Freehand drag -> smooth into a closed smooth curve.
      draw.rawPoints.push(endPt);
      const smoothed = smoothClosedLasso(draw.rawPoints);
      const bbox = computeBoundingBox(smoothed);
      if (smoothed.length < 3 || (bbox.x2 - bbox.x1 < 0.015 && bbox.y2 - bbox.y1 < 0.015)) {
        this.openPinPopover(draw.ptsNs, draw.timecode, endPt);
        return;
      }

      this.openPopover({
        mode: 'create',
        shape: 'lasso',
        ptsNs: draw.ptsNs,
        timecode: draw.timecode,
        normX: (bbox.x1 + bbox.x2) * 0.5,
        normY: bbox.y1,
        rect: bbox,
        contour: smoothed,
        initialText: '',
      });
    };

    this.deps.stageEl.addEventListener('pointerup', finishDraw);
    this.deps.stageEl.addEventListener('pointercancel', () => {
      if (this.activeDraw) {
        this.activeDraw = null;
        this.renderSvg();
      }
    });

    this.deps.notesToggleBtn.addEventListener('click', () => {
      this.drawerOpen = !this.drawerOpen;
      this.renderDrawer();
    });

    this.deps.applyNowBtn.addEventListener('click', () => {
      void this.handleApplyNow();
    });

    window.addEventListener('keydown', (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        if (this.activeDraw) {
          ev.preventDefault();
          this.activeDraw = null;
          this.renderSvg();
        } else if (this.popoverState) {
          ev.preventDefault();
          this.closePopover();
        } else if (this.drawerOpen) {
          ev.preventDefault();
          this.drawerOpen = false;
          this.renderDrawer();
        }
      }
    });
  }

  private openPinPopover(ptsNs: number, timecode: string, pt: NormPoint): void {
    this.openPopover({
      mode: 'create',
      shape: 'pin',
      ptsNs,
      timecode,
      normX: pt.x,
      normY: pt.y,
      initialText: '',
    });
  }

  private openEditForNote(note: ReviewStickyNote): void {
    this.deps.onSeekTo(note.ptsNs);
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
      initialText: note.text,
    });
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

  private readonly normalizedToStagePx = (normX: number, normY: number): { x: number; y: number } => {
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
    this.renderSvg();
  }

  private positionPopover(pop: HTMLElement, normX: number, normY: number): void {
    positionStickyPopover(
      pop,
      this.deps.stageEl.getBoundingClientRect(),
      this.normalizedToStagePx(normX, normY),
    );
  }

  private closePopover(): void {
    if (this.popoverEl) {
      this.popoverEl.remove();
      this.popoverEl = null;
    }
    this.popoverState = null;
    this.renderSvg();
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
      activeDraw: this.activeDraw,
      toStagePx: this.normalizedToStagePx,
      onEditNote: (note) => this.openEditForNote(note),
    });
  }

  private renderPins(): void {
    renderStickyPins({
      layerEl: this.deps.layerEl,
      loaded: this.deps.getPlaybackContext().loaded,
      notes: this.notes,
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
    const count = this.notes.length;
    this.deps.notesToggleBtn.hidden = count === 0;
    this.deps.notesToggleBtn.textContent = `意见 (${count})`;
    this.deps.applyNowBtn.disabled = count === 0 || this.sending;
    this.deps.applyNowBtn.textContent = this.sending
      ? '发送中...'
      : count > 0
        ? `马上修改 (${count})`
        : '马上修改';
  }

  private renderDrawer(): void {
    renderNotesDrawer({
      notesDrawerEl: this.deps.notesDrawerEl,
      drawerOpen: this.drawerOpen,
      notes: this.notes,
      onClearAll: () => {
        this.notes = [];
        this.drawerOpen = false;
        this.closePopover();
        this.notifyNotesChanged();
        this.renderAll();
      },
      onSelectNote: (note) => {
        this.deps.onSeekTo(note.ptsNs);
        this.drawerOpen = false;
        this.renderDrawer();
      },
      onDeleteNote: (noteId) => {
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
}
