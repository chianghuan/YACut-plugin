import { getLocale, msg } from './i18n';
import { getCanvasToolsCopy } from './i18n/canvas_tools_i18n';
import type { DraftJsonMessage, TimelineMessage } from './protocol';
import type { ReviewStickyNote, TimelineNoteTarget } from './sticky_notes_types';
import type { TimelinePlayheadClock } from './timeline_clock';
import {
  buildTracksDom,
  extractTimelineTarget,
  findTimelineTargetElement,
  msToPx,
  msToX,
  parseSidecarSubtitleMetaFromDraftJson,
  renderTimelineRulers,
  renderTrackLabels,
  renderTrackNotePins,
  repositionTracksInPlace,
  type SidecarSubtitleTrackMeta,
  TIMELINE_PAD_X,
  updateStickyClipOverlays,
} from './timeline_dom';
import { TimelineThumbnailStripRenderer } from './timeline_thumbs';

export interface TimelinePanelDeps {
  clock: TimelinePlayheadClock;
  footerEl: HTMLElement;
  toggleBtn: HTMLButtonElement;
  resizeHandleEl?: HTMLElement | null;
  labelsEl: HTMLElement;
  scrollEl: HTMLElement;
  contentEl: HTMLElement;
  rulerEl: HTMLElement;
  rulerBottomEl: HTMLElement;
  tracksEl: HTMLElement;
  playheadEl: HTMLElement;
  getOriginAndToken: () => { origin: string; token: string } | null;
  onScrubBegin: () => void;
  onScrubTo: (ptsNs: number) => void;
  onScrubEnd: (ptsNs: number) => void;
  onSeekTo: (ptsNs: number) => void;
  onSelectObjectForNote?: (
    target: TimelineNoteTarget,
    ptsNs: number,
    anchorClientX?: number,
  ) => void;
  onEditNote?: (note: ReviewStickyNote) => void;
}

const MAX_PX_PER_SEC = 2000; // Up to 20px per 10ms minor tick (50ms major tick = 100px)
const TL_HEIGHT_STORAGE_KEY = 'yacut_review_deck_tl_height';
const DEFAULT_TL_HEIGHT_PX = 176;
const MIN_TL_HEIGHT_PX = 92;

export class TimelinePanelController {
  private readonly deps: TimelinePanelDeps;
  private readonly clock: TimelinePlayheadClock;
  private readonly thumbs: TimelineThumbnailStripRenderer;
  private readonly resizeObserver: ResizeObserver;

  private timeline: TimelineMessage | null = null;
  private sidecarMeta = new Map<string, SidecarSubtitleTrackMeta>();
  private notes: ReviewStickyNote[] = [];
  private expanded = false;
  private loaded = false;
  private domBuilt = false;
  private pxPerSec = 60;
  private fitMode = true;

  private scrubbing = false;
  private scrubStarted = false;
  private scrubPointerId: number | null = null;
  private downClientX = 0;
  private downClientY = 0;
  private downTarget: TimelineNoteTarget | null = null;
  private downElement: HTMLElement | null = null;
  private selectedEl: HTMLElement | null = null;
  private editingNoteId: string | null = null;
  private panelHeightPx = DEFAULT_TL_HEIGHT_PX;
  private lastScrollWidth = 0;
  private scrubRafId: number | null = null;
  private pendingScrubNs: number | null = null;

  constructor(deps: TimelinePanelDeps) {
    this.deps = deps;
    this.clock = deps.clock;
    this.clock.onPtsChange(() => this.updatePlayheadPosition());
    this.thumbs = new TimelineThumbnailStripRenderer(deps.getOriginAndToken);
    this.restorePanelHeight();
    this.bindEvents();
    this.bindResizeHandle();
    this.resizeObserver = new ResizeObserver(() => {
      if (!this.expanded || !this.timeline) return;
      const width = this.deps.scrollEl.clientWidth;
      if (width <= 0 || width === this.lastScrollWidth) return;
      this.lastScrollWidth = width;
      if (this.fitMode) {
        this.applyFitZoom();
      } else {
        this.scheduleThumbs(90);
      }
    });
    this.resizeObserver.observe(this.deps.scrollEl);
  }

  public setLoaded(loaded: boolean): void {
    this.loaded = loaded;
    this.deps.toggleBtn.disabled = !loaded;
    if (!loaded) {
      this.sidecarMeta.clear();
      if (this.expanded) {
        this.setExpanded(false);
      }
    }
  }

  public setTimeline(timeline: TimelineMessage): void {
    this.timeline = timeline;
    this.sidecarMeta.clear();
    this.clock.setDurationMs(timeline.duration_ms);
    this.domBuilt = false;
    this.lastScrollWidth = 0;
    this.deps.toggleBtn.disabled = !this.loaded || timeline.tracks.length === 0;
    if (this.expanded) {
      if (this.fitMode) {
        this.applyFitZoom();
      } else {
        this.syncLayout(true);
      }
    }
  }

  public needsSidecarDraftMeta(): boolean {
    if (!this.timeline) return false;
    return this.timeline.tracks.some((t) => t.kind === 'subtitle' && t.clips.length === 0);
  }

  public applyDraftJson(res: DraftJsonMessage): void {
    if (res.error || !res.content || !this.timeline) return;
    this.sidecarMeta = parseSidecarSubtitleMetaFromDraftJson(res.content);
    if (this.domBuilt) {
      buildTracksDom(this.deps.tracksEl, this.timeline, this.pxPerSec, this.sidecarMeta);
      this.renderNotePins();
      updateStickyClipOverlays(this.deps.tracksEl, this.deps.scrollEl.scrollLeft, this.pxPerSec);
      this.scheduleThumbs(20);
    }
  }

  public setPlayhead(
    ptsNs: number,
    opts?: { durationNs?: number; playing?: boolean; source?: 'state' | 'frame' },
  ): void {
    this.clock.syncFromServer(ptsNs, opts);
  }

  public setReviewNotes(notes: ReviewStickyNote[]): void {
    this.notes = notes;
    if (this.expanded) {
      this.renderRulers();
    }
    if (this.domBuilt) {
      this.renderNotePins();
    }
  }

  public refreshLocale(): void {
    this.deps.toggleBtn.title = msg().curtainTitle;
    if (this.deps.resizeHandleEl) {
      this.deps.resizeHandleEl.title = getCanvasToolsCopy(getLocale()).tlResizeTitle;
    }
    if (this.domBuilt && this.timeline) {
      buildTracksDom(this.deps.tracksEl, this.timeline, this.pxPerSec, this.sidecarMeta);
      this.renderNotePins();
      updateStickyClipOverlays(this.deps.tracksEl, this.deps.scrollEl.scrollLeft, this.pxPerSec);
      this.scheduleThumbs(20);
    }
  }

  public clearSelection(): void {
    if (this.selectedEl) {
      this.selectedEl.classList.remove('is-selected');
      this.selectedEl = null;
    }
  }

  public selectTarget(target?: TimelineNoteTarget): void {
    this.clearSelection();
    if (!target) return;
    const el = findTimelineTargetElement(this.deps.tracksEl, target);
    if (el) {
      el.classList.add('is-selected');
      this.selectedEl = el;
      const bodyEl = this.deps.scrollEl.closest<HTMLElement>('.timeline-body');
      if (this.expanded && bodyEl) {
        const bodyRect = bodyEl.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        if (bodyRect.height > 0) {
          if (elRect.top < bodyRect.top) {
            bodyEl.scrollTop = Math.max(0, bodyEl.scrollTop - (bodyRect.top - elRect.top + 8));
          } else if (elRect.bottom > bodyRect.bottom) {
            bodyEl.scrollTop += elRect.bottom - bodyRect.bottom + 8;
          }
        }
      }
    }
  }

  public setEditingNote(noteId: string | null): void {
    this.editingNoteId = noteId;
    this.syncEditingNoteHighlight();
  }

  public getNoteAnchorClientX(note: ReviewStickyNote): number | null {
    if (!this.expanded) return null;
    const scrollRect = this.deps.scrollEl.getBoundingClientRect();
    if (scrollRect.width <= 10) return null;

    const clampToScroll = (x: number): number =>
      Math.max(scrollRect.left + 12, Math.min(scrollRect.right - 12, x));

    const pinEl = this.deps.tracksEl.querySelector<HTMLElement>(
      `.tl-note-pin[data-note-id="${CSS.escape(note.id)}"]`,
    );
    if (pinEl) {
      const r = pinEl.getBoundingClientRect();
      if (r.width > 0) {
        return clampToScroll(r.left + r.width * 0.5);
      }
    }

    if (note.target) {
      const targetEl = findTimelineTargetElement(this.deps.tracksEl, note.target);
      if (targetEl) {
        const r = targetEl.getBoundingClientRect();
        if (r.width > 0) {
          const visLeft = Math.max(scrollRect.left, r.left);
          const visRight = Math.min(scrollRect.right, r.right);
          return clampToScroll((visLeft + visRight) * 0.5);
        }
      }
    }

    const contentRect = this.deps.contentEl.getBoundingClientRect();
    return clampToScroll(contentRect.left + msToX(note.ptsNs / 1_000_000, this.pxPerSec));
  }

  private syncEditingNoteHighlight(): void {
    for (const el of this.deps.contentEl.querySelectorAll('.is-note-editing')) {
      el.classList.remove('is-note-editing');
    }
    if (!this.editingNoteId) return;
    const escapedId = CSS.escape(this.editingNoteId);
    this.deps.rulerEl
      .querySelector(`.tl-note-dot[data-note-id="${escapedId}"]`)
      ?.classList.add('is-note-editing');
    this.deps.tracksEl
      .querySelector(`.tl-note-pin[data-note-id="${escapedId}"]`)
      ?.classList.add('is-note-editing');
  }

  public highlightNote(note: ReviewStickyNote | null): void {
    for (const el of this.deps.contentEl.querySelectorAll('.is-note-hovered')) {
      el.classList.remove('is-note-hovered');
    }
    if (!note) return;

    const escapedId = CSS.escape(note.id);
    this.deps.rulerEl
      .querySelector(`.tl-note-dot[data-note-id="${escapedId}"]`)
      ?.classList.add('is-note-hovered');
    this.deps.tracksEl
      .querySelector(`.tl-note-pin[data-note-id="${escapedId}"]`)
      ?.classList.add('is-note-hovered');
    if (note.shape === 'timeline' && note.target) {
      findTimelineTargetElement(this.deps.tracksEl, note.target)?.classList.add('is-note-hovered');
    }
  }

  public clearCache(): void {
    this.thumbs.clearCache();
  }

  public dispose(): void {
    this.resizeObserver.disconnect();
    if (this.scrubRafId !== null) {
      window.cancelAnimationFrame(this.scrubRafId);
      this.scrubRafId = null;
    }
    this.thumbs.dispose();
  }

  public setExpanded(next: boolean): void {
    if (this.expanded === next) return;
    this.expanded = next;
    if (!next) {
      this.lastScrollWidth = 0;
    }
    this.deps.footerEl.dataset.expanded = next ? 'true' : 'false';
    this.deps.toggleBtn.setAttribute('aria-expanded', next ? 'true' : 'false');
    if (next && this.timeline) {
      window.requestAnimationFrame(() => {
        if (!this.expanded) return;
        if (this.fitMode) {
          this.applyFitZoom();
        } else {
          this.syncLayout(!this.domBuilt);
        }
      });
    }
  }

  private jumpAndEditNote(note: ReviewStickyNote): void {
    this.clock.jumpTo(note.ptsNs, 300);
    if (this.deps.onEditNote) {
      this.deps.onEditNote(note);
    } else {
      this.deps.onSeekTo(note.ptsNs);
    }
  }

  private clampPanelHeight(raw: number): number {
    const maxH = Math.max(160, Math.min(480, Math.floor(window.innerHeight * 0.55)));
    return Math.round(Math.max(MIN_TL_HEIGHT_PX, Math.min(maxH, raw)));
  }

  private applyPanelHeight(px: number, persist: boolean): void {
    this.panelHeightPx = this.clampPanelHeight(px);
    this.deps.footerEl.style.setProperty('--tl-h', `${this.panelHeightPx}px`);
    if (persist) {
      try {
        window.localStorage.setItem(TL_HEIGHT_STORAGE_KEY, String(this.panelHeightPx));
      } catch {
        // Ignore storage errors in sandboxed iframes.
      }
    }
  }

  private restorePanelHeight(): void {
    try {
      const saved = Number(window.localStorage.getItem(TL_HEIGHT_STORAGE_KEY));
      if (Number.isFinite(saved) && saved >= MIN_TL_HEIGHT_PX) {
        this.applyPanelHeight(saved, false);
        return;
      }
    } catch {
      // Ignore storage errors.
    }
    this.applyPanelHeight(DEFAULT_TL_HEIGHT_PX, false);
  }

  private bindResizeHandle(): void {
    const handle = this.deps.resizeHandleEl;
    if (!handle) return;

    let resizing = false;
    let pointerId: number | null = null;
    let startY = 0;
    let startHeight = DEFAULT_TL_HEIGHT_PX;

    handle.addEventListener('dblclick', (ev) => {
      ev.preventDefault();
      this.applyPanelHeight(DEFAULT_TL_HEIGHT_PX, true);
    });

    handle.addEventListener('pointerdown', (ev: PointerEvent) => {
      if (ev.button !== 0 || !this.expanded) return;
      ev.preventDefault();
      resizing = true;
      pointerId = ev.pointerId;
      startY = ev.clientY;
      startHeight = this.panelHeightPx;
      this.deps.footerEl.classList.add('is-resizing');
      try {
        handle.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore.
      }
    });

    handle.addEventListener('pointermove', (ev: PointerEvent) => {
      if (!resizing || ev.pointerId !== pointerId) return;
      const deltaY = startY - ev.clientY;
      this.applyPanelHeight(startHeight + deltaY, false);
    });

    const endResize = (ev: PointerEvent) => {
      if (!resizing || ev.pointerId !== pointerId) return;
      resizing = false;
      pointerId = null;
      this.deps.footerEl.classList.remove('is-resizing');
      try {
        if (handle.hasPointerCapture(ev.pointerId)) {
          handle.releasePointerCapture(ev.pointerId);
        }
      } catch {
        // Ignore.
      }
      this.applyPanelHeight(this.panelHeightPx, true);
    };

    handle.addEventListener('pointerup', endResize);
    handle.addEventListener('pointercancel', endResize);
  }

  private bindEvents(): void {
    this.deps.toggleBtn.addEventListener('click', () => {
      if (!this.loaded) return;
      this.setExpanded(!this.expanded);
    });

    this.deps.scrollEl.addEventListener(
      'wheel',
      (ev: WheelEvent) => {
        if (!this.expanded || !this.timeline) return;
        if (ev.shiftKey || (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) && Math.abs(ev.deltaX) > 0)) {
          const delta = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
          this.deps.scrollEl.scrollLeft += delta;
          ev.preventDefault();
          return;
        }
        if (ev.deltaY !== 0) {
          ev.preventDefault();
          const rect = this.deps.scrollEl.getBoundingClientRect();
          this.zoomBy(ev.deltaY < 0 ? 1.2 : 1 / 1.2, ev.clientX - rect.left);
        }
      },
      { passive: false },
    );

    this.deps.scrollEl.addEventListener('scroll', () => {
      if (!this.expanded) return;
      this.renderRulers();
      updateStickyClipOverlays(this.deps.tracksEl, this.deps.scrollEl.scrollLeft, this.pxPerSec);
      this.scheduleThumbs(60);
    });

    this.deps.contentEl.addEventListener('pointerdown', (ev: PointerEvent) => {
      if (ev.button !== 0 || !this.timeline || this.clock.currentDurationMs <= 0) return;
      const target = ev.target as HTMLElement | null;
      if (target?.closest('.tl-note-dot') || target?.closest('.tl-note-pin')) return;

      ev.preventDefault();
      this.scrubbing = true;
      this.scrubStarted = false;
      this.downClientX = ev.clientX;
      this.downClientY = ev.clientY;
      const extracted = extractTimelineTarget(target);
      this.downTarget = extracted?.target ?? null;
      this.downElement = extracted?.el ?? null;
      this.scrubPointerId = ev.pointerId;
      try {
        this.deps.contentEl.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore if capture unsupported.
      }
      this.clock.beginScrub(this.clientXToPtsNs(ev.clientX));
    });

    this.deps.contentEl.addEventListener('pointermove', (ev: PointerEvent) => {
      if (!this.scrubbing || ev.pointerId !== this.scrubPointerId) return;
      if (!this.scrubStarted) {
        if (Math.hypot(ev.clientX - this.downClientX, ev.clientY - this.downClientY) < 5) return;
        this.scrubStarted = true;
        this.deps.onScrubBegin();
      }
      const ptsNs = this.clientXToPtsNs(ev.clientX);
      this.clock.updateScrub(ptsNs);
      this.pendingScrubNs = ptsNs;
      if (this.scrubRafId === null) {
        this.scrubRafId = window.requestAnimationFrame(() => {
          this.scrubRafId = null;
          if (this.scrubbing && this.scrubStarted && this.pendingScrubNs !== null) {
            const nextPts = this.pendingScrubNs;
            this.pendingScrubNs = null;
            this.deps.onScrubTo(nextPts);
          }
        });
      }
    });

    const finishScrub = (ev: PointerEvent) => {
      if (!this.scrubbing || ev.pointerId !== this.scrubPointerId) return;
      const wasDrag = this.scrubStarted;
      const clickedTarget = this.downTarget;
      const clickedEl = this.downElement;
      this.scrubbing = false;
      this.scrubStarted = false;
      this.downTarget = null;
      this.downElement = null;
      this.scrubPointerId = null;
      this.pendingScrubNs = null;
      if (this.scrubRafId !== null) {
        window.cancelAnimationFrame(this.scrubRafId);
        this.scrubRafId = null;
      }
      try {
        if (this.deps.contentEl.hasPointerCapture(ev.pointerId)) {
          this.deps.contentEl.releasePointerCapture(ev.pointerId);
        }
      } catch {
        // Ignore.
      }
      const ptsNs = this.clientXToPtsNs(ev.clientX);
      this.clock.endScrub(ptsNs, !clickedTarget, 1000);

      if (wasDrag) {
        this.deps.onScrubEnd(ptsNs);
      } else {
        this.deps.onSeekTo(ptsNs);
        if (clickedTarget && this.deps.onSelectObjectForNote) {
          let anchorClientX = ev.clientX;
          if (clickedEl) {
            const elRect = clickedEl.getBoundingClientRect();
            const scrollRect = this.deps.scrollEl.getBoundingClientRect();
            const visLeft = Math.max(scrollRect.left, elRect.left);
            const visRight = Math.min(scrollRect.right, elRect.right);
            if (visRight > visLeft) {
              anchorClientX =
                elRect.width <= 160
                  ? (visLeft + visRight) * 0.5
                  : Math.max(visLeft + 12, Math.min(visRight - 12, ev.clientX));
            }
          }
          this.deps.onSelectObjectForNote(clickedTarget, ptsNs, anchorClientX);
          this.clearSelection();
          if (clickedEl) {
            clickedEl.classList.add('is-selected');
            this.selectedEl = clickedEl;
          }
        }
      }
    };
    this.deps.contentEl.addEventListener('pointerup', finishScrub);
    this.deps.contentEl.addEventListener('pointercancel', finishScrub);
  }

  private minPxPerSec(): number {
    const viewW = Math.max(160, this.deps.scrollEl.clientWidth - TIMELINE_PAD_X * 2);
    const durSec = Math.max(0.5, this.clock.currentDurationMs / 1000);
    return Math.max(4, viewW / durSec);
  }

  private applyFitZoom(): void {
    this.fitMode = true;
    this.pxPerSec = Math.min(MAX_PX_PER_SEC, this.minPxPerSec());
    this.syncLayout(!this.domBuilt);
    this.deps.scrollEl.scrollLeft = 0;
  }

  private zoomBy(factor: number, anchorViewportX?: number): void {
    if (!this.timeline || this.clock.currentDurationMs <= 0) return;
    const minPps = this.minPxPerSec();
    const oldPps = this.pxPerSec;
    const clamped = Math.max(minPps, Math.min(MAX_PX_PER_SEC, oldPps * factor));
    const enteringFit = clamped <= minPps * 1.02;
    const nextPps = enteringFit ? minPps : clamped;
    if (Math.abs(nextPps - oldPps) < 0.01 && this.fitMode === enteringFit) return;
    this.fitMode = enteringFit;

    const anchorX =
      typeof anchorViewportX === 'number' ? anchorViewportX : this.deps.scrollEl.clientWidth * 0.5;
    const anchorTimeSec =
      Math.max(0, this.deps.scrollEl.scrollLeft + anchorX - TIMELINE_PAD_X) / oldPps;

    this.pxPerSec = nextPps;
    this.syncLayout(false);
    this.deps.scrollEl.scrollLeft = enteringFit
      ? 0
      : Math.max(0, TIMELINE_PAD_X + anchorTimeSec * nextPps - anchorX);
    this.renderRulers();
    updateStickyClipOverlays(this.deps.tracksEl, this.deps.scrollEl.scrollLeft, this.pxPerSec);
  }

  private clientXToPtsNs(clientX: number): number {
    const rect = this.deps.contentEl.getBoundingClientRect();
    const localX = Math.max(0, clientX - rect.left - TIMELINE_PAD_X);
    const ms = Math.max(0, Math.min(this.clock.currentDurationMs, (localX / this.pxPerSec) * 1000));
    return Math.round(ms * 1_000_000);
  }

  private updatePlayheadPosition(): void {
    if (!this.expanded || this.clock.currentDurationMs <= 0) return;
    const x = msToX(this.clock.currentPtsNs / 1_000_000, this.pxPerSec);
    this.deps.playheadEl.style.transform = `translateX(${x.toFixed(2)}px)`;
  }

  private syncLayout(rebuildDom: boolean): void {
    if (!this.timeline) return;
    this.lastScrollWidth = this.deps.scrollEl.clientWidth;
    if (this.fitMode) {
      this.deps.scrollEl.style.overflowX = 'hidden';
      this.deps.contentEl.style.width = '100%';
    } else {
      this.deps.scrollEl.style.overflowX = 'auto';
      const totalW = Math.max(
        this.deps.scrollEl.clientWidth,
        Math.ceil(msToPx(this.clock.currentDurationMs, this.pxPerSec)) + TIMELINE_PAD_X * 2 + 12,
      );
      this.deps.contentEl.style.width = `${totalW}px`;
    }

    if (rebuildDom || !this.domBuilt) {
      renderTrackLabels(this.deps.labelsEl, this.timeline.tracks);
      buildTracksDom(this.deps.tracksEl, this.timeline, this.pxPerSec, this.sidecarMeta);
      this.renderNotePins();
      this.domBuilt = true;
    } else {
      repositionTracksInPlace(this.deps.tracksEl, this.pxPerSec);
    }

    this.renderRulers();
    updateStickyClipOverlays(this.deps.tracksEl, this.deps.scrollEl.scrollLeft, this.pxPerSec);
    this.updatePlayheadPosition();
    this.scheduleThumbs(rebuildDom ? 20 : 100);
  }

  private renderRulers(): void {
    if (!this.timeline) return;
    renderTimelineRulers({
      rulerEl: this.deps.rulerEl,
      rulerBottomEl: this.deps.rulerBottomEl,
      scrollEl: this.deps.scrollEl,
      durationMs: this.clock.currentDurationMs,
      pxPerSec: this.pxPerSec,
      notes: this.notes,
      onHoverNote: (note) => this.highlightNote(note),
      onClickNote: (note) => this.jumpAndEditNote(note),
    });
    this.syncEditingNoteHighlight();
  }

  private renderNotePins(): void {
    renderTrackNotePins({
      tracksEl: this.deps.tracksEl,
      notes: this.notes,
      pxPerSec: this.pxPerSec,
      onHoverNote: (note) => this.highlightNote(note),
      onClickNote: (note) => this.jumpAndEditNote(note),
    });
    this.syncEditingNoteHighlight();
  }

  private scheduleThumbs(delayMs: number): void {
    this.thumbs.schedule(delayMs, () => {
      if (!this.expanded || !this.timeline) return null;
      return {
        scrollEl: this.deps.scrollEl,
        tracksEl: this.deps.tracksEl,
        timeline: this.timeline,
        pxPerSec: this.pxPerSec,
      };
    });
  }
}
