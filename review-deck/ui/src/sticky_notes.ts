import type { VideoRectCss } from './canvas_renderer';
import { msg } from './i18n';
import { clamp01 } from './lasso_geometry';
import type { AnnotationSnapshotSavedMessage, HitTestResultMessage } from './protocol';
import { StageDrawGestureController } from './sticky_draw_gesture';
import {
  createStickyPopoverDom,
  positionStickyPopover,
  renderNotesDrawer,
  renderScrubberNoteMarkers,
  renderStickyPins,
  renderStickySvg,
  updateStickyPopoverClipBadge,
} from './sticky_notes_renderer';
import {
  type DraftPopoverState,
  formatTimecode,
  type NormPoint,
  parseServerNotes,
  type ReviewStickyNote,
  type StickyNotesDeps,
  type TimelineNoteTarget,
} from './sticky_notes_types';

export {
  type AnnotationMode,
  formatTimecode,
  formatTriggerPromptForAgent,
  type NormPoint,
  type NormRect,
  type NoteShape,
  type ReviewNote,
  type ReviewStickyNote,
  type StickyNotesDeps,
  shapeLabel,
} from './sticky_notes_types';

const MAX_SNAPSHOT_EDGE_PX = 1280;
const MAX_PENDING_HIT_TESTS = 64;

export class StickyNotesController {
  private readonly deps: StickyNotesDeps;
  private readonly gesture: StageDrawGestureController;
  private notes: ReviewStickyNote[] = [];
  private nextId = 1;
  private nextHitTestReqId = 1;
  private readonly pendingHitTests = new Map<number, string>();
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
        const noteId = this.allocUniqueNoteId();
        this.openPopover({
          mode: 'create',
          noteId,
          shape: 'pin',
          ptsNs,
          timecode,
          normX: pt.x,
          normY: pt.y,
          initialText: '',
        });
        this.requestHitTestForNote(noteId, ptsNs, pt.x, pt.y);
      },
      onCompleteRect: (ptsNs, timecode, rect) => {
        const noteId = this.allocUniqueNoteId();
        this.openPopover({
          mode: 'create',
          noteId,
          shape: 'rect',
          ptsNs,
          timecode,
          normX: rect.x1,
          normY: rect.y1,
          rect,
          initialText: '',
        });
        this.requestHitTestForNote(
          noteId,
          ptsNs,
          (rect.x1 + rect.x2) * 0.5,
          (rect.y1 + rect.y2) * 0.5,
        );
      },
      onCompleteLasso: (ptsNs, timecode, bbox, contour) => {
        const noteId = this.allocUniqueNoteId();
        this.openPopover({
          mode: 'create',
          noteId,
          shape: 'lasso',
          ptsNs,
          timecode,
          normX: (bbox.x1 + bbox.x2) * 0.5,
          normY: bbox.y1,
          rect: bbox,
          contour,
          initialText: '',
        });
        this.requestHitTestForNote(
          noteId,
          ptsNs,
          (bbox.x1 + bbox.x2) * 0.5,
          (bbox.y1 + bbox.y2) * 0.5,
        );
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

  public openTimelineNoteComposer(
    target: TimelineNoteTarget,
    ptsNs: number,
    anchorClientX?: number,
  ): void {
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
      normY: 0.92,
      target,
      anchorClientX,
      initialText: '',
    });
    this.deps.onEditTimelineTarget?.(target);
  }

  public reposition(): void {
    this.renderSvg();
    this.renderPins();
    if (this.popoverEl && this.popoverState) {
      this.positionCurrentPopover(this.popoverEl, this.popoverState);
    }
  }

  public syncTimeline(): void {
    this.renderScrubberMarkers();
  }

  public syncNotesFromServer(rawNotes: unknown[]): void {
    this.notes = parseServerNotes(rawNotes, () => this.allocUniqueNoteId());
    for (const n of this.notes) {
      const m = /^note-(\d+)$/.exec(n.id);
      if (m) {
        this.nextId = Math.max(this.nextId, Number(m[1]) + 1);
      }
    }
    if (this.notes.length === 0) {
      this.drawerOpen = false;
    }
    this.renderAll();
  }

  public handleHitTestResult(res: HitTestResultMessage): void {
    const noteId = this.pendingHitTests.get(res.req_id);
    if (noteId !== undefined) {
      this.pendingHitTests.delete(res.req_id);
    }
    if (!noteId) return;

    const isActiveCreatePopover =
      this.popoverState?.mode === 'create' && this.popoverState.noteId === noteId;

    if (!res.hit || !res.clip_id) {
      if (isActiveCreatePopover) {
        this.deps.onHitTestHighlight?.(null);
      }
      return;
    }

    const trackId = res.track_id || undefined;
    if (isActiveCreatePopover && this.popoverState) {
      this.popoverState.clip_id = res.clip_id;
      this.popoverState.track_id = trackId;
      if (this.popoverEl) {
        updateStickyPopoverClipBadge(this.popoverEl, trackId, res.clip_id);
      }
      this.deps.onHitTestHighlight?.(res);
      return;
    }

    const existing = this.notes.find((n) => n.id === noteId);
    if (existing) {
      existing.clip_id = res.clip_id;
      existing.track_id = trackId;
      this.notifyNotesChanged();
      this.renderAll();
    }
  }

  public handleAnnotationSnapshotSaved(res: AnnotationSnapshotSavedMessage): void {
    if (!res.note_id || !res.annotated_image_path) return;
    const note = this.notes.find((n) => n.id === res.note_id);
    if (!note) return;
    if (note.annotated_image_path === res.annotated_image_path) return;
    note.annotated_image_path = res.annotated_image_path;
    this.notifyNotesChanged();
    this.renderDrawer();
  }

  public captureNoteSnapshotDataUrl(note: ReviewStickyNote, noteNumber?: number): string | null {
    const canvas =
      this.deps.getPreviewCanvas?.() ??
      (document.getElementById('preview-canvas') as HTMLCanvasElement | null);
    if (!canvas || canvas.width <= 0 || canvas.height <= 0) {
      return null;
    }

    const canvasRect = canvas.getBoundingClientRect();
    const scaleX = canvasRect.width > 0 ? canvas.width / canvasRect.width : 1;
    const scaleY = canvasRect.height > 0 ? canvas.height / canvasRect.height : 1;
    const videoRect = this.deps.getVideoRectCss();

    let sx = 0;
    let sy = 0;
    let sw = canvas.width;
    let sh = canvas.height;
    if (videoRect && videoRect.width > 10 && videoRect.height > 10) {
      sx = Math.max(0, Math.round(videoRect.x * scaleX));
      sy = Math.max(0, Math.round(videoRect.y * scaleY));
      sw = Math.min(canvas.width - sx, Math.max(1, Math.round(videoRect.width * scaleX)));
      sh = Math.min(canvas.height - sy, Math.max(1, Math.round(videoRect.height * scaleY)));
    }
    if (sw <= 0 || sh <= 0) return null;

    const maxEdge = Math.max(sw, sh);
    const outScale = maxEdge > MAX_SNAPSHOT_EDGE_PX ? MAX_SNAPSHOT_EDGE_PX / maxEdge : 1;
    const outW = Math.max(1, Math.round(sw * outScale));
    const outH = Math.max(1, Math.round(sh * outScale));

    const offscreen = document.createElement('canvas');
    offscreen.width = outW;
    offscreen.height = outH;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return null;

    try {
      ctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, outW, outH);
      this.drawNoteOverlayOnCanvas(ctx, note, outW, outH, noteNumber);
      return offscreen.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  private drawNoteOverlayOnCanvas(
    ctx: CanvasRenderingContext2D,
    note: ReviewStickyNote,
    outW: number,
    outH: number,
    noteNumber?: number,
  ): void {
    const k = Math.max(1, Math.min(outW, outH) / 720);
    const lineW = Math.max(2.5, 3 * k);

    ctx.save();
    if (note.shape === 'rect' && note.rect) {
      const rx = note.rect.x1 * outW;
      const ry = note.rect.y1 * outH;
      const rw = Math.max(2, (note.rect.x2 - note.rect.x1) * outW);
      const rh = Math.max(2, (note.rect.y2 - note.rect.y1) * outH);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = lineW;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeRect(rx, ry, rw, rh);
    } else if (note.shape === 'lasso' && note.contour && note.contour.length >= 3) {
      const pts = note.contour.map((p) => ({ x: p.x * outW, y: p.y * outH }));
      const n = pts.length;
      const tension = 1 / 6;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 0; i < n; i += 1) {
        const p0 = pts[(i - 1 + n) % n];
        const p1 = pts[i];
        const p2 = pts[(i + 1) % n];
        const p3 = pts[(i + 2) % n];
        const c1x = p1.x + (p2.x - p0.x) * tension;
        const c1y = p1.y + (p2.y - p0.y) * tension;
        const c2x = p2.x - (p3.x - p1.x) * tension;
        const c2y = p2.y - (p3.y - p1.y) * tension;
        ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2.x, p2.y);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = lineW;
      ctx.fill();
      ctx.stroke();
    }

    const px = note.normX * outW;
    const py = note.normY * outH;

    if (note.shape === 'pin') {
      ctx.beginPath();
      ctx.arc(px, py, 19 * k, 0, Math.PI * 2);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = Math.max(2, 2.5 * k);
      ctx.stroke();
    }

    const badgeR = 13 * k;
    ctx.beginPath();
    ctx.arc(px, py, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.lineWidth = Math.max(2, 2.2 * k);
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    const idx =
      noteNumber ?? Math.max(1, this.notes.findIndex((existing) => existing.id === note.id) + 1);
    ctx.fillStyle = '#18181b';
    ctx.font = `700 ${Math.round(12 * k)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(idx), px, py + 0.5 * k);
    ctx.restore();
  }

  private requestHitTestForNote(noteId: string, ptsNs: number, x: number, y: number): void {
    if (!this.deps.onRequestHitTest) return;
    if (this.pendingHitTests.size >= MAX_PENDING_HIT_TESTS) {
      const oldest = this.pendingHitTests.keys().next().value;
      if (oldest !== undefined) {
        this.pendingHitTests.delete(oldest);
      }
    }
    const reqId = this.nextHitTestReqId++;
    this.pendingHitTests.set(reqId, noteId);
    this.deps.onRequestHitTest({
      req_id: reqId,
      pts_ns: Math.round(ptsNs),
      x: clamp01(x),
      y: clamp01(y),
    });
  }

  private captureAndSaveAnnotationSnapshot(note: ReviewStickyNote, noteNumber: number): void {
    if (note.shape === 'timeline' || !this.deps.onSaveAnnotationSnapshot) return;
    const dataUrl = this.captureNoteSnapshotDataUrl(note, noteNumber);
    if (!dataUrl) return;
    this.deps.onSaveAnnotationSnapshot({
      note_id: note.id,
      png_base64: dataUrl,
    });
  }

  private allocUniqueNoteId(): string {
    const existing = new Set(this.notes.map((n) => n.id));
    let candidate = `note-${this.nextId++}`;
    while (existing.has(candidate)) {
      candidate = `note-${this.nextId++}`;
    }
    return candidate;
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
    const anchorClientX = note.shape === 'timeline' ? this.resolveTimelineClientX(note) : undefined;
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
      clip_id: note.clip_id,
      track_id: note.track_id,
      anchorClientX,
      initialText: note.text,
    });
  }

  private resolveTimelineClientX(note: ReviewStickyNote): number | undefined {
    const fromTimeline = this.deps.getTimelineNoteAnchorClientX?.(note);
    if (typeof fromTimeline === 'number' && Number.isFinite(fromTimeline)) {
      return fromTimeline;
    }
    const durationNs = this.deps.getPlaybackContext().durationNs;
    const markersRect = this.deps.scrubberMarkersEl.getBoundingClientRect();
    if (durationNs > 0 && markersRect.width > 10) {
      const ratio = Math.min(1, Math.max(0, note.ptsNs / durationNs));
      return markersRect.left + ratio * markersRect.width;
    }
    return undefined;
  }

  private setHoveredNote(note: ReviewStickyNote | null): void {
    for (const el of this.deps.layerEl.querySelectorAll('.sticky-pin.is-highlighted')) {
      el.classList.remove('is-highlighted');
    }
    for (const el of this.deps.svgEl.querySelectorAll('.sticky-shape.is-highlighted')) {
      el.classList.remove('is-highlighted');
    }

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
        let savedNote: ReviewStickyNote | null = null;
        let savedNoteNumber = noteNumber;
        let shouldCaptureSnapshot = false;

        if (state.mode === 'edit' && state.noteId) {
          const existing = this.notes.find((n) => n.id === state.noteId);
          if (existing) {
            existing.text = text;
            savedNote = existing;
            shouldCaptureSnapshot = existing.shape !== 'timeline' && !existing.annotated_image_path;
          }
        } else {
          const newNote: ReviewStickyNote = {
            id: state.noteId ?? this.allocUniqueNoteId(),
            shape: state.shape,
            ptsNs: state.ptsNs,
            timecode: state.timecode,
            normX: state.normX,
            normY: state.normY,
            rect: state.rect,
            contour: state.contour,
            target: state.target,
            clip_id: state.clip_id,
            track_id: state.track_id,
            text,
          };
          this.notes.push(newNote);
          savedNote = newNote;
          savedNoteNumber = this.notes.length;
          shouldCaptureSnapshot = newNote.shape !== 'timeline';
        }
        this.closePopover();
        this.notifyNotesChanged();
        this.renderAll();
        if (savedNote && shouldCaptureSnapshot) {
          this.captureAndSaveAnnotationSnapshot(savedNote, savedNoteNumber);
        }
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
    this.positionCurrentPopover(pop, state);
    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    this.deps.onEditingNoteChange?.(state.mode === 'edit' ? (state.noteId ?? null) : null);
    this.renderSvg();
    this.renderPins();
  }

  private positionCurrentPopover(pop: HTMLElement, state: DraftPopoverState): void {
    const stageRect = this.deps.stageEl.getBoundingClientRect();
    if (state.shape === 'timeline') {
      let clientX = state.anchorClientX;
      if (state.mode === 'edit' && state.noteId) {
        const note = this.notes.find((n) => n.id === state.noteId);
        if (note) {
          clientX = this.resolveTimelineClientX(note) ?? clientX;
        }
      }
      const x =
        typeof clientX === 'number' && Number.isFinite(clientX)
          ? clientX - stageRect.left
          : stageRect.width * 0.5;
      positionStickyPopover(pop, stageRect, { x, y: stageRect.height }, { centerAbove: true });
      return;
    }
    const anchorX = state.rect ? state.rect.x2 : state.normX;
    const anchorY = state.rect ? state.rect.y1 : state.normY;
    positionStickyPopover(pop, stageRect, this.normalizedToStagePx(anchorX, anchorY));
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
      this.deps.onEditTimelineTarget?.(undefined);
      this.deps.onHitTestHighlight?.(null);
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
    const baseLabel =
      m
        .notesCount(count)
        .replace(/\s*\(\d+\)\s*$/, '')
        .trim() || m.notesCount(count);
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
    const sparkIcon =
      '<svg class="btn-icon" viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true">' +
      '<path d="M8 1.5l1.45 3.95L13.5 6.9l-4.05 1.45L8 12.3l-1.45-3.95L2.5 6.9l4.05-1.45L8 1.5z"/>' +
      '<path d="M12.6 10.6l.65 1.75 1.75.65-1.75.65-.65 1.75-.65-1.75-1.75-.65 1.75-.65.65-1.75z" opacity="0.85"/>' +
      '</svg>';
    const label = this.sending ? m.applyNowSending : m.applyNow;
    this.deps.applyNowBtn.innerHTML = `${sparkIcon}<span>${label}</span>`;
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
