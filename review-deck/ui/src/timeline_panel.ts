import { getLocale, msg } from './i18n';
import { getCanvasToolsCopy } from './i18n/canvas_tools_i18n';
import type { DraftJsonMessage, TimelineMessage } from './protocol';
import type { ReviewStickyNote, TimelineNoteTarget } from './sticky_notes_types';
import type { TimelinePlayheadClock } from './timeline_clock';
import {
  buildTracksDom,
  extractTimelineTarget,
  findTimelineTargetElement,
  isCompactTrack,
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
import { type ScheduleThumbsOptions, TimelineThumbnailStripRenderer } from './timeline_thumbs';
import { TimelineWaveformRenderer } from './timeline_waveforms';

export interface HoveredTimelineClip {
  trackId: string;
  clipId: string;
  label: string;
  type: string;
  startMs: number;
  endMs: number;
}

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
  onHoverClip?: (clip: HoveredTimelineClip | null) => void;
}

const MAX_PX_PER_SEC = 2000; // Up to 20px per 10ms minor tick (50ms major tick = 100px)
const TL_HEIGHT_STORAGE_KEY = 'yacut_review_deck_tl_height';
const DEFAULT_TL_HEIGHT_PX = 240;
const MIN_TL_HEIGHT_PX = 92;
const TRACK_HEIGHT_VIDEO_PX = 48;
const TRACK_HEIGHT_COMPACT_PX = 30;
const EXTRA_TRACK_ROW_PX = 36;
const RULERS_AND_CHROME_PX = 41; // top ruler (22) + bottom ruler (11) + scrollbar/border (8)
const MAX_AUTO_TRACK_ROWS = 10;

export class TimelinePanelController {
  private readonly deps: TimelinePanelDeps;
  private readonly bodyEl: HTMLElement;
  private readonly gridEl: HTMLElement | null;
  private readonly clock: TimelinePlayheadClock;
  private readonly thumbs: TimelineThumbnailStripRenderer;
  private readonly waveforms: TimelineWaveformRenderer;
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
  private hasCustomHeight = false;
  private lastScrollWidth = 0;
  private lastScrollLeft = 0;
  private scrubRafId: number | null = null;
  private pendingScrubNs: number | null = null;
  private lastPointerClientX = 0;
  private autoScrollRafId: number | null = null;
  private autoScrollLastTs = 0;
  private autoScrollFrac = 0;
  private hoveredClipKey: string | null = null;
  private hoveredMatteChipEl: HTMLElement | null = null;
  private matteTooltipEl: HTMLElement | null = null;

  constructor(deps: TimelinePanelDeps) {
    this.deps = deps;
    this.bodyEl = deps.scrollEl.closest<HTMLElement>('.timeline-body') ?? deps.scrollEl;
    this.gridEl = deps.scrollEl.closest<HTMLElement>('.timeline-grid');
    this.clock = deps.clock;
    this.clock.onPtsChange(() => this.updatePlayheadPosition());
    this.thumbs = new TimelineThumbnailStripRenderer(deps.getOriginAndToken);
    this.waveforms = new TimelineWaveformRenderer(deps.getOriginAndToken);
    this.restorePanelHeight();
    this.bindEvents();
    this.bindResizeHandle();
    this.resizeObserver = new ResizeObserver(() => {
      if (!this.expanded || !this.timeline) return;
      const width = this.getTrackViewportWidth();
      if (width <= 0 || width === this.lastScrollWidth) return;
      this.lastScrollWidth = width;
      if (this.fitMode) {
        this.applyFitZoom();
      } else {
        this.scheduleThumbs(90);
      }
    });
    this.resizeObserver.observe(this.bodyEl);
  }

  public setLoaded(loaded: boolean): void {
    this.loaded = loaded;
    this.deps.toggleBtn.disabled = !loaded;
    if (!loaded) {
      this.sidecarMeta.clear();
      this.clearHoveredClip();
      this.clearHoveredMatteChip();
      if (this.expanded) {
        this.setExpanded(false);
      }
    }
  }

  public setTimeline(timeline: TimelineMessage): void {
    this.timeline = timeline;
    this.sidecarMeta.clear();
    this.waveforms.clearCache();
    this.clearHoveredClip();
    this.clearHoveredMatteChip();
    this.clock.setDurationMs(timeline.duration_ms);
    this.domBuilt = false;
    this.lastScrollWidth = 0;
    this.deps.toggleBtn.disabled = !this.loaded || timeline.tracks.length === 0;
    if (!this.hasCustomHeight) {
      this.applyPanelHeight(this.computeAutoPanelHeight(), false);
    }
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
      updateStickyClipOverlays(this.deps.tracksEl, this.bodyEl.scrollLeft, this.pxPerSec);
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
      updateStickyClipOverlays(this.deps.tracksEl, this.bodyEl.scrollLeft, this.pxPerSec);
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
      const bodyEl = this.bodyEl;
      if (this.expanded && bodyEl) {
        const bodyRect = bodyEl.getBoundingClientRect();
        const visibleBottom = bodyRect.top + bodyEl.clientHeight;
        const elRect = el.getBoundingClientRect();
        if (bodyEl.clientHeight > 0) {
          if (elRect.top < bodyRect.top) {
            bodyEl.scrollTop = Math.max(0, bodyEl.scrollTop - (bodyRect.top - elRect.top + 8));
          } else if (elRect.bottom > visibleBottom) {
            bodyEl.scrollTop += elRect.bottom - visibleBottom + 8;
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
    const scrollRect = this.getTrackViewportRect();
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
    this.waveforms.clearCache();
  }

  public dispose(): void {
    this.clearHoveredClip();
    this.clearHoveredMatteChip();
    if (this.matteTooltipEl) {
      this.matteTooltipEl.remove();
      this.matteTooltipEl = null;
    }
    this.resizeObserver.disconnect();
    this.stopAutoScrollLoop();
    if (this.scrubRafId !== null) {
      window.cancelAnimationFrame(this.scrubRafId);
      this.scrubRafId = null;
    }
    this.thumbs.dispose();
    this.waveforms.dispose();
  }

  public setExpanded(next: boolean): void {
    if (this.expanded === next) return;
    this.expanded = next;
    if (!next) {
      this.lastScrollWidth = 0;
      this.clearHoveredClip();
      this.clearHoveredMatteChip();
    } else if (!this.hasCustomHeight && this.timeline) {
      this.applyPanelHeight(this.computeAutoPanelHeight(), false);
    }
    this.deps.footerEl.dataset.expanded = next ? 'true' : 'false';
    this.deps.toggleBtn.setAttribute('aria-expanded', next ? 'true' : 'false');
    if (next && this.timeline) {
      window.requestAnimationFrame(() => {
        if (!this.expanded) return;
        if (this.fitMode) {
          this.applyFitZoom();
        } else {
          this.syncLayout(!this.domBuilt, true);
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

  private computeAutoPanelHeight(): number {
    if (!this.timeline || this.timeline.tracks.length === 0) {
      return DEFAULT_TL_HEIGHT_PX;
    }
    const tracks = this.timeline.tracks;
    const targetRows = Math.min(MAX_AUTO_TRACK_ROWS, tracks.length + 2);
    const visibleTracks = Math.min(tracks.length, targetRows);
    let tracksHeight = 0;
    for (let i = 0; i < visibleTracks; i += 1) {
      tracksHeight += isCompactTrack(tracks[i]) ? TRACK_HEIGHT_COMPACT_PX : TRACK_HEIGHT_VIDEO_PX;
    }
    const extraRows = Math.max(0, targetRows - visibleTracks);
    return RULERS_AND_CHROME_PX + tracksHeight + extraRows * EXTRA_TRACK_ROW_PX;
  }

  private clampPanelHeight(raw: number): number {
    const maxH = Math.max(220, Math.min(540, Math.floor(window.innerHeight * 0.6)));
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
        this.hasCustomHeight = true;
        this.applyPanelHeight(saved, false);
        return;
      }
    } catch {
      // Ignore storage errors.
    }
    this.hasCustomHeight = false;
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
      this.hasCustomHeight = false;
      try {
        window.localStorage.removeItem(TL_HEIGHT_STORAGE_KEY);
      } catch {
        // Ignore storage errors.
      }
      this.applyPanelHeight(this.computeAutoPanelHeight(), false);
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
      this.hasCustomHeight = true;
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
          this.bodyEl.scrollLeft += delta;
          ev.preventDefault();
          return;
        }
        if (ev.deltaY !== 0) {
          ev.preventDefault();
          const viewport = this.getTrackViewportRect();
          this.zoomBy(ev.deltaY < 0 ? 1.2 : 1 / 1.2, ev.clientX - viewport.left);
        }
      },
      { passive: false },
    );

    this.bodyEl.addEventListener('scroll', () => {
      if (!this.expanded) return;
      if (this.hoveredMatteChipEl) {
        this.clearHoveredMatteChip();
      }
      const nextScrollLeft = this.bodyEl.scrollLeft;
      if (nextScrollLeft !== this.lastScrollLeft) {
        this.lastScrollLeft = nextScrollLeft;
        this.renderRulers();
        updateStickyClipOverlays(this.deps.tracksEl, nextScrollLeft, this.pxPerSec);
      }
      this.scheduleThumbs(40, { throttle: true });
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
      this.lastPointerClientX = ev.clientX;
      const extracted = extractTimelineTarget(target);
      this.downTarget = extracted?.target ?? null;
      this.downElement = extracted?.el ?? null;
      this.scrubPointerId = ev.pointerId;
      try {
        this.deps.contentEl.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore if capture unsupported.
      }
      const { clampedX } = this.clampScrubClientX(ev.clientX);
      // Only move the playhead immediately on pointerdown for ruler / blank space.
      // Clicking a timeline object (clip / FX chip / transition) keeps the playhead
      // stationary unless the user drags past the scrub threshold.
      if (!this.downTarget) {
        this.clock.beginScrub(this.clientXToPtsNs(clampedX));
      }
    });

    this.deps.contentEl.addEventListener('pointermove', (ev: PointerEvent) => {
      if (!this.scrubbing || ev.pointerId !== this.scrubPointerId) return;
      this.lastPointerClientX = ev.clientX;
      if (!this.scrubStarted) {
        if (Math.hypot(ev.clientX - this.downClientX, ev.clientY - this.downClientY) < 5) return;
        this.scrubStarted = true;
        if (this.downTarget) {
          const { clampedX: startX } = this.clampScrubClientX(ev.clientX);
          this.clock.beginScrub(this.clientXToPtsNs(startX));
        }
        this.deps.onScrubBegin();
      }
      const { clampedX, overshoot } = this.clampScrubClientX(ev.clientX);
      const ptsNs = this.clientXToPtsNs(clampedX);
      this.clock.updateScrub(ptsNs);
      this.scheduleScrubSeek(ptsNs);
      if (overshoot !== 0) {
        this.ensureAutoScrollLoop();
      } else {
        this.stopAutoScrollLoop();
      }
    });

    const finishScrub = (ev: PointerEvent) => {
      if (!this.scrubbing || ev.pointerId !== this.scrubPointerId) return;
      const wasDrag = this.scrubStarted;
      const clickedTarget = this.downTarget;
      const clickedEl = this.downElement;
      const isCancel = ev.type === 'pointercancel';
      this.scrubbing = false;
      this.scrubStarted = false;
      this.downTarget = null;
      this.downElement = null;
      this.scrubPointerId = null;
      this.pendingScrubNs = null;
      this.stopAutoScrollLoop();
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
      const { clampedX } = this.clampScrubClientX(ev.clientX);
      let ptsNs = this.clientXToPtsNs(clampedX);

      if (wasDrag) {
        this.clock.endScrub(ptsNs, true, 1000);
        this.deps.onScrubEnd(ptsNs);
      } else if (clickedTarget) {
        // Pure click on a timeline object: do not move playhead; open note composer on pointerup.
        if (!isCancel && this.deps.onSelectObjectForNote) {
          if (
            typeof clickedTarget.startMs === 'number' &&
            typeof clickedTarget.endMs === 'number' &&
            clickedTarget.endMs > clickedTarget.startMs
          ) {
            const minNs = clickedTarget.startMs * 1e6;
            const maxNs = Math.max(minNs, clickedTarget.endMs * 1e6 - 1e6);
            if (ptsNs < minNs || ptsNs > maxNs) {
              ptsNs = Math.round((minNs + maxNs) * 0.5);
            }
          }
          let anchorClientX = ev.clientX;
          if (clickedEl) {
            const elRect = clickedEl.getBoundingClientRect();
            const scrollRect = this.getTrackViewportRect();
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
        }
      } else {
        this.clock.endScrub(ptsNs, true, 1000);
        if (!isCancel) {
          this.deps.onSeekTo(ptsNs);
          this.clearSelection();
        }
      }
    };
    this.deps.contentEl.addEventListener('pointerup', finishScrub);
    this.deps.contentEl.addEventListener('pointercancel', finishScrub);

    this.deps.tracksEl.addEventListener('pointerover', (ev: PointerEvent) => {
      if (!this.expanded || !this.timeline) return;
      const target = ev.target as HTMLElement | null;
      const matteChipEl = target?.closest<HTMLElement>('.tl-matte-chip') ?? null;
      if (matteChipEl !== this.hoveredMatteChipEl) {
        this.setHoveredMatteChip(matteChipEl);
      }
      const overChip = Boolean(target?.closest('.tl-fx-chip, .tl-matte-chip'));
      const clipEl = overChip ? null : (target?.closest<HTMLElement>('.tl-clip') ?? null);
      const clip = clipEl ? this.extractHoveredClip(clipEl) : null;
      const nextKey = clip ? `${clip.trackId}\0${clip.clipId}` : null;
      if (nextKey !== this.hoveredClipKey) {
        this.hoveredClipKey = nextKey;
        this.deps.onHoverClip?.(clip);
      }
    });

    this.deps.tracksEl.addEventListener('pointerleave', () => {
      this.clearHoveredClip();
      this.clearHoveredMatteChip();
    });
  }

  private clearHoveredMatteChip(): void {
    if (this.hoveredMatteChipEl !== null) {
      this.hoveredMatteChipEl = null;
    }
    for (const el of this.deps.labelsEl.querySelectorAll('.is-matte-source-hovered')) {
      el.classList.remove('is-matte-source-hovered');
    }
    for (const el of this.deps.tracksEl.querySelectorAll('.is-matte-source-hovered')) {
      el.classList.remove('is-matte-source-hovered');
    }
    if (this.matteTooltipEl) {
      this.matteTooltipEl.hidden = true;
    }
  }

  private setHoveredMatteChip(chipEl: HTMLElement | null): void {
    this.clearHoveredMatteChip();
    if (!chipEl) return;
    this.hoveredMatteChipEl = chipEl;

    const matteTrack = chipEl.dataset.matteTrack ?? '';
    const matteEffect = chipEl.dataset.matteEffect ?? '';
    const mattePort = chipEl.dataset.mattePort ?? '';
    const rawMode = chipEl.dataset.matteMode ?? 'alpha';
    const inverted = chipEl.dataset.matteInvert === '1';

    if (matteTrack) {
      const escaped = CSS.escape(matteTrack);
      this.deps.labelsEl
        .querySelector(`.tl-label-row[data-track-id="${escaped}"]`)
        ?.classList.add('is-matte-source-hovered');
      this.deps.tracksEl
        .querySelector(`.tl-track-lane[data-track-id="${escaped}"]`)
        ?.classList.add('is-matte-source-hovered');
    } else if (matteEffect) {
      const escaped = CSS.escape(matteEffect);
      for (const el of this.deps.tracksEl.querySelectorAll(
        `.tl-fx-chip[data-effect-id="${escaped}"]`,
      )) {
        el.classList.add('is-matte-source-hovered');
      }
    }

    this.showMatteTooltip(chipEl, {
      mode: rawMode,
      inverted,
      track: matteTrack,
      effect: matteEffect,
      port: mattePort,
    });
  }

  private showMatteTooltip(
    chipEl: HTMLElement,
    info: { mode: string; inverted: boolean; track: string; effect: string; port: string },
  ): void {
    if (!this.matteTooltipEl) {
      const tip = document.createElement('div');
      tip.className = 'tl-matte-tooltip';
      tip.setAttribute('role', 'tooltip');
      tip.hidden = true;
      this.deps.footerEl.appendChild(tip);
      this.matteTooltipEl = tip;
    }

    const isZh = getLocale().startsWith('zh');
    const modeKey = info.mode.toLowerCase();
    const isInv = info.inverted || modeKey.includes('inv');
    const isLuma = modeKey.includes('luma');
    let modeLabel: string;
    if (isZh) {
      if (isLuma) {
        modeLabel = isInv ? '反相亮度蒙版' : '亮度蒙版';
      } else {
        modeLabel = isInv ? '反相 Alpha 蒙版' : 'Alpha 蒙版';
      }
    } else if (isLuma) {
      modeLabel = isInv ? 'Inverted Luma Matte' : 'Luma Matte';
    } else {
      modeLabel = isInv ? 'Inverted Alpha Matte' : 'Alpha Matte';
    }

    let sourceLine = '';
    if (info.effect) {
      if (isZh) {
        sourceLine = info.port ? `特效 ${info.effect} · 端口 ${info.port}` : `特效 ${info.effect}`;
      } else {
        sourceLine = info.port
          ? `Effect ${info.effect} · port ${info.port}`
          : `Effect ${info.effect}`;
      }
    } else if (info.track) {
      sourceLine = isZh ? `轨道 ${info.track}` : `Track ${info.track}`;
    }

    this.matteTooltipEl.innerHTML = '';
    const titleEl = document.createElement('span');
    titleEl.className = 'tl-matte-tooltip-mode';
    titleEl.textContent = `◐ ${modeLabel}`;
    this.matteTooltipEl.appendChild(titleEl);
    if (sourceLine) {
      const sepEl = document.createElement('span');
      sepEl.className = 'tl-matte-tooltip-sep';
      sepEl.textContent = '·';
      const srcEl = document.createElement('span');
      srcEl.className = 'tl-matte-tooltip-source';
      srcEl.textContent = sourceLine;
      this.matteTooltipEl.append(sepEl, srcEl);
    }

    this.matteTooltipEl.hidden = false;
    const chipRect = chipEl.getBoundingClientRect();
    const tipRect = this.matteTooltipEl.getBoundingClientRect();
    const margin = 8;
    const gap = 8;
    let left = chipRect.right + gap;
    if (left + tipRect.width > window.innerWidth - margin) {
      left = Math.max(margin, chipRect.left - tipRect.width - gap);
    }
    let top = chipRect.top + chipRect.height * 0.5 - tipRect.height * 0.5;
    top = Math.max(margin, Math.min(window.innerHeight - tipRect.height - margin, top));
    this.matteTooltipEl.style.left = `${left.toFixed(1)}px`;
    this.matteTooltipEl.style.top = `${top.toFixed(1)}px`;
  }

  private clearHoveredClip(): void {
    if (this.hoveredClipKey !== null) {
      this.hoveredClipKey = null;
      this.deps.onHoverClip?.(null);
    }
  }

  private extractHoveredClip(clipEl: HTMLElement): HoveredTimelineClip | null {
    const trackId = clipEl.dataset.trackId ?? '';
    const clipId = clipEl.dataset.clipId ?? '';
    const type = clipEl.dataset.type ?? '';
    if (!trackId || !clipId || type === 'audio' || type === 'subtitle-sidecar') {
      return null;
    }
    const startMs = Number(clipEl.dataset.startMs ?? '0');
    const endMs = Number(clipEl.dataset.endMs ?? '0');
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
      return null;
    }
    return {
      trackId,
      clipId,
      label: clipEl.dataset.label ?? clipId,
      type,
      startMs,
      endMs,
    };
  }

  private getLabelsWidth(): number {
    return this.deps.labelsEl.offsetWidth || 108;
  }

  private getTrackViewportWidth(): number {
    return Math.max(0, this.bodyEl.clientWidth - this.getLabelsWidth());
  }

  private getTrackViewportRect(): { left: number; right: number; width: number } {
    const bodyRect = this.bodyEl.getBoundingClientRect();
    const left = bodyRect.left + this.getLabelsWidth();
    const right = bodyRect.left + this.bodyEl.clientWidth;
    return { left, right, width: Math.max(0, right - left) };
  }

  /**
   * Clamps a pointer clientX to the visible track viewport inset by TIMELINE_PAD_X
   * on both sides, returning the clamped X and signed overshoot distance in pixels.
   */
  private clampScrubClientX(clientX: number): { clampedX: number; overshoot: number } {
    const viewport = this.getTrackViewportRect();
    if (viewport.width <= 0) {
      return { clampedX: clientX, overshoot: 0 };
    }
    const pad = Math.min(TIMELINE_PAD_X, viewport.width * 0.25);
    const minX = viewport.left + pad;
    const maxX = viewport.right - pad;
    if (clientX < minX) {
      return { clampedX: minX, overshoot: clientX - minX };
    }
    if (clientX > maxX) {
      return { clampedX: maxX, overshoot: clientX - maxX };
    }
    return { clampedX: clientX, overshoot: 0 };
  }

  private scheduleScrubSeek(ptsNs: number): void {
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
  }

  private ensureAutoScrollLoop(): void {
    if (this.autoScrollRafId !== null) return;
    this.autoScrollLastTs = performance.now();
    this.autoScrollFrac = 0;
    const tick = (now: number) => {
      this.autoScrollRafId = null;
      if (!this.scrubbing || !this.scrubStarted || !this.expanded) return;

      const { clampedX, overshoot } = this.clampScrubClientX(this.lastPointerClientX);
      if (overshoot === 0) {
        this.autoScrollFrac = 0;
        return;
      }

      const maxScrollLeft = Math.max(0, this.bodyEl.scrollWidth - this.bodyEl.clientWidth);
      const prevScrollLeft = this.bodyEl.scrollLeft;
      if (
        maxScrollLeft <= 0 ||
        (overshoot < 0 && prevScrollLeft <= 0) ||
        (overshoot > 0 && prevScrollLeft >= maxScrollLeft)
      ) {
        this.autoScrollFrac = 0;
        return;
      }

      const dtSec = Math.min(0.05, Math.max(0.001, (now - this.autoScrollLastTs) / 1000));
      this.autoScrollLastTs = now;

      const dist = Math.abs(overshoot);
      const speedPxPerSec = Math.min(2400, 35 + dist * 4.5 + dist * dist * 0.035);
      const deltaPx = Math.sign(overshoot) * speedPxPerSec * dtSec;

      this.autoScrollFrac += deltaPx;
      const wholePx =
        this.autoScrollFrac > 0 ? Math.floor(this.autoScrollFrac) : Math.ceil(this.autoScrollFrac);
      if (wholePx !== 0) {
        this.autoScrollFrac -= wholePx;
        const nextScrollLeft = Math.max(0, Math.min(maxScrollLeft, prevScrollLeft + wholePx));
        if (nextScrollLeft !== prevScrollLeft) {
          this.bodyEl.scrollLeft = nextScrollLeft;
          this.lastScrollLeft = this.bodyEl.scrollLeft;
          this.renderRulers();
          updateStickyClipOverlays(this.deps.tracksEl, this.bodyEl.scrollLeft, this.pxPerSec);
          this.scheduleThumbs(32, { throttle: true });

          const ptsNs = this.clientXToPtsNs(clampedX);
          this.clock.updateScrub(ptsNs);
          this.scheduleScrubSeek(ptsNs);
        }
      }

      this.autoScrollRafId = window.requestAnimationFrame(tick);
    };
    this.autoScrollRafId = window.requestAnimationFrame(tick);
  }

  private stopAutoScrollLoop(): void {
    if (this.autoScrollRafId !== null) {
      window.cancelAnimationFrame(this.autoScrollRafId);
      this.autoScrollRafId = null;
    }
    this.autoScrollFrac = 0;
  }

  private minPxPerSec(): number {
    const viewW = Math.max(160, this.getTrackViewportWidth() - TIMELINE_PAD_X * 2);
    const durSec = Math.max(0.5, this.clock.currentDurationMs / 1000);
    return Math.max(0.05, viewW / durSec);
  }

  private applyFitZoom(): void {
    this.fitMode = true;
    this.pxPerSec = Math.min(MAX_PX_PER_SEC, this.minPxPerSec());
    this.syncLayout(!this.domBuilt);
    this.bodyEl.scrollLeft = 0;
    this.lastScrollLeft = 0;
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
      typeof anchorViewportX === 'number' ? anchorViewportX : this.getTrackViewportWidth() * 0.5;
    const anchorTimeSec = Math.max(0, this.bodyEl.scrollLeft + anchorX - TIMELINE_PAD_X) / oldPps;

    this.pxPerSec = nextPps;
    this.syncLayout(false, false);
    this.bodyEl.scrollLeft = enteringFit
      ? 0
      : Math.max(0, TIMELINE_PAD_X + anchorTimeSec * nextPps - anchorX);
    this.lastScrollLeft = this.bodyEl.scrollLeft;
    this.renderRulers();
    updateStickyClipOverlays(this.deps.tracksEl, this.bodyEl.scrollLeft, this.pxPerSec);
  }

  private clientXToPtsNs(clientX: number): number {
    const rect = this.deps.contentEl.getBoundingClientRect();
    const localX = Math.max(0, clientX - rect.left - TIMELINE_PAD_X);
    const ms = Math.max(0, Math.min(this.clock.currentDurationMs, (localX / this.pxPerSec) * 1000));
    return Math.round(ms * 1_000_000);
  }

  private ensurePlayheadVisible(): void {
    if (!this.expanded || this.scrubbing || this.fitMode || this.clock.currentDurationMs <= 0) {
      return;
    }
    const viewW = this.getTrackViewportWidth();
    if (viewW <= 0) return;
    const maxScrollLeft = Math.max(0, this.bodyEl.scrollWidth - this.bodyEl.clientWidth);
    if (maxScrollLeft <= 0) return;

    const pad = Math.min(TIMELINE_PAD_X, viewW * 0.25);
    const x = msToX(this.clock.currentPtsNs / 1_000_000, this.pxPerSec);
    const scrollLeft = this.bodyEl.scrollLeft;
    const visibleMinX = scrollLeft + pad;
    const visibleMaxX = scrollLeft + viewW - pad;

    let nextScrollLeft: number | null = null;
    if (this.clock.isPlaying) {
      // Page-turn follow during playback: when the playhead reaches the right edge (or starts
      // off-screen), turn the page so the playhead lands near the left (~12% margin). This avoids
      // subpixel-transform vs integer-scrollLeft sawtooth jitter and 60fps ruler DOM rebuilds.
      const leadMargin = Math.min(Math.max(pad, viewW * 0.12), 72);
      if (x > visibleMaxX || x < visibleMinX) {
        nextScrollLeft = Math.max(0, Math.min(maxScrollLeft, Math.round(x - leadMargin)));
      }
    } else if (x < visibleMinX) {
      nextScrollLeft = Math.max(0, Math.round(x - pad));
    } else if (x > visibleMaxX) {
      nextScrollLeft = Math.min(maxScrollLeft, Math.round(x - (viewW - pad)));
    }

    if (nextScrollLeft !== null && Math.abs(nextScrollLeft - scrollLeft) > 0.5) {
      this.bodyEl.scrollLeft = nextScrollLeft;
      this.lastScrollLeft = this.bodyEl.scrollLeft;
      this.renderRulers();
      updateStickyClipOverlays(this.deps.tracksEl, this.bodyEl.scrollLeft, this.pxPerSec);
      this.scheduleThumbs(32, { throttle: true });
    }
  }

  private updatePlayheadPosition(reveal = true): void {
    if (!this.expanded || this.clock.currentDurationMs <= 0) return;
    const x = msToX(this.clock.currentPtsNs / 1_000_000, this.pxPerSec);
    this.deps.playheadEl.style.transform = `translateX(${x.toFixed(2)}px)`;
    if (reveal) {
      this.ensurePlayheadVisible();
    }
  }

  private syncLayout(rebuildDom: boolean, revealPlayhead = rebuildDom): void {
    if (!this.timeline) return;
    const labelsW = this.getLabelsWidth();
    const viewW = this.getTrackViewportWidth();
    this.lastScrollWidth = viewW;
    const requiredW =
      Math.ceil(msToPx(this.clock.currentDurationMs, this.pxPerSec)) + TIMELINE_PAD_X * 2;
    if (this.fitMode && requiredW <= viewW + 2) {
      this.bodyEl.style.overflowX = 'hidden';
      if (this.gridEl) this.gridEl.style.width = '100%';
      this.deps.contentEl.style.width = '100%';
    } else {
      this.bodyEl.style.overflowX = 'auto';
      const totalW = Math.max(viewW, requiredW + 12);
      if (this.gridEl) this.gridEl.style.width = `${labelsW + totalW}px`;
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
    updateStickyClipOverlays(this.deps.tracksEl, this.bodyEl.scrollLeft, this.pxPerSec);
    this.updatePlayheadPosition(revealPlayhead);
    this.scheduleThumbs(rebuildDom ? 20 : 100);
  }

  private renderRulers(): void {
    if (!this.timeline) return;
    renderTimelineRulers({
      rulerEl: this.deps.rulerEl,
      rulerBottomEl: this.deps.rulerBottomEl,
      scrollLeft: this.bodyEl.scrollLeft,
      viewWidth: this.getTrackViewportWidth(),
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

  private scheduleThumbs(delayMs: number, opts?: ScheduleThumbsOptions): void {
    const getContext = () => {
      if (!this.expanded || !this.timeline) return null;
      return {
        scrollEl: this.bodyEl,
        viewWidth: this.getTrackViewportWidth(),
        tracksEl: this.deps.tracksEl,
        timeline: this.timeline,
        pxPerSec: this.pxPerSec,
      };
    };
    this.thumbs.schedule(delayMs, getContext, opts);
    this.waveforms.schedule(delayMs, getContext, opts);
  }
}
