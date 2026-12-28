import type { VideoRectCss } from './canvas_renderer';
import { formatTimecode } from './controls';

export type AnnotationMode = 'pin' | 'rect' | 'lasso';

export interface NormPoint {
  x: number;
  y: number;
}

export interface NormRect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface ReviewStickyNote {
  id: string;
  shape: AnnotationMode;
  ptsNs: number;
  timecode: string;
  /** Anchor point in normalized video coords (pin point, rect top-left, or lasso top-most point). */
  normX: number;
  normY: number;
  /** Present for 'rect' and 'lasso' (bounding box of the closed curve). */
  rect?: NormRect;
  /** Simplified closed contour points in normalized video coords (present for 'lasso'). */
  contour?: NormPoint[];
  text: string;
}

export interface StickyNotesDeps {
  stageEl: HTMLElement;
  layerEl: HTMLElement;
  svgEl: SVGSVGElement;
  scrubberMarkersEl: HTMLElement;
  notesToggleBtn: HTMLButtonElement;
  notesDrawerEl: HTMLElement;
  applyNowBtn: HTMLButtonElement;
  toastEl: HTMLElement;
  getVideoRectCss: () => VideoRectCss | null;
  getPlaybackContext: () => {
    loaded: boolean;
    playing: boolean;
    ptsNs: number;
    durationNs: number;
    draftPath: string;
  };
  onPauseForNote: () => void;
  onSeekTo: (ptsNs: number) => void;
  onNotesChange?: (notes: ReviewStickyNote[]) => void;
  onApplyNotes: (notes: ReviewStickyNote[], draftPath: string) => Promise<{ sent: boolean; message: string }>;
}

interface DraftPopoverState {
  mode: 'create' | 'edit';
  noteId?: string;
  shape: AnnotationMode;
  ptsNs: number;
  timecode: string;
  normX: number;
  normY: number;
  rect?: NormRect;
  contour?: NormPoint[];
  initialText: string;
}

interface ActiveDrawState {
  pointerId: number;
  shape: 'rect' | 'lasso';
  startedDragging: boolean;
  startClientX: number;
  startClientY: number;
  ptsNs: number;
  timecode: string;
  start: NormPoint;
  current: NormPoint;
  rawPoints: NormPoint[];
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function normalizeRect(a: NormPoint, b: NormPoint): NormRect {
  return {
    x1: clamp01(Math.min(a.x, b.x)),
    y1: clamp01(Math.min(a.y, b.y)),
    x2: clamp01(Math.max(a.x, b.x)),
    y2: clamp01(Math.max(a.y, b.y)),
  };
}

function computeBoundingBox(pts: NormPoint[]): NormRect {
  let x1 = 1;
  let y1 = 1;
  let x2 = 0;
  let y2 = 0;
  for (const p of pts) {
    if (p.x < x1) x1 = p.x;
    if (p.y < y1) y1 = p.y;
    if (p.x > x2) x2 = p.x;
    if (p.y > y2) y2 = p.y;
  }
  return { x1: clamp01(x1), y1: clamp01(y1), x2: clamp01(x2), y2: clamp01(y2) };
}

/**
 * Resample & lightly Chaikin-smooth a freehand trajectory into a clean closed loop
 * with 10..24 evenly spaced control points (eliminating hand jitter).
 */
function smoothClosedLasso(raw: NormPoint[]): NormPoint[] {
  if (raw.length < 3) return raw;

  // 1. Filter near-duplicate samples.
  const deduped: NormPoint[] = [raw[0]];
  for (let i = 1; i < raw.length; i++) {
    const prev = deduped[deduped.length - 1];
    const dx = raw[i].x - prev.x;
    const dy = raw[i].y - prev.y;
    if (Math.hypot(dx, dy) >= 0.008) {
      deduped.push(raw[i]);
    }
  }
  if (deduped.length < 3) return deduped;

  // 2. Compute closed perimeter length and resample uniformly to targetCount points.
  const n = deduped.length;
  const segLens: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < n; i++) {
    const a = deduped[i];
    const b = deduped[(i + 1) % n];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    segLens.push(d);
    totalLen += d;
  }
  if (totalLen < 0.02) return deduped;

  const targetCount = Math.max(10, Math.min(20, Math.round(totalLen * 28)));
  const step = totalLen / targetCount;
  const resampled: NormPoint[] = [];
  let segIdx = 0;
  let segAccum = 0;
  for (let k = 0; k < targetCount; k++) {
    const distTarget = k * step;
    while (segIdx < n - 1 && segAccum + segLens[segIdx] < distTarget) {
      segAccum += segLens[segIdx];
      segIdx++;
    }
    const len = segLens[segIdx] || 1e-6;
    const t = clamp01((distTarget - segAccum) / len);
    const a = deduped[segIdx];
    const b = deduped[(segIdx + 1) % n];
    resampled.push({
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
    });
  }

  // 3. Two passes of gentle Laplacian smoothing on the closed ring for organic smoothness.
  let pts = resampled;
  for (let pass = 0; pass < 2; pass++) {
    const next: NormPoint[] = [];
    const m = pts.length;
    for (let i = 0; i < m; i++) {
      const prev = pts[(i - 1 + m) % m];
      const curr = pts[i];
      const nxt = pts[(i + 1) % m];
      next.push({
        x: clamp01(0.25 * prev.x + 0.5 * curr.x + 0.25 * nxt.x),
        y: clamp01(0.25 * prev.y + 0.5 * curr.y + 0.25 * nxt.y),
      });
    }
    pts = next;
  }

  return pts;
}

/**
 * Convert a closed ring of points (already in stage CSS px) into a C1-smooth closed
 * cubic Bezier SVG path using Catmull-Rom tangents.
 */
function buildClosedSmoothSvgPath(pxPoints: Array<{ x: number; y: number }>): string {
  const n = pxPoints.length;
  if (n < 3) return '';
  const tension = 1 / 6;
  let d = `M ${pxPoints[0].x.toFixed(1)} ${pxPoints[0].y.toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pxPoints[(i - 1 + n) % n];
    const p1 = pxPoints[i];
    const p2 = pxPoints[(i + 1) % n];
    const p3 = pxPoints[(i + 2) % n];

    const c1x = p1.x + (p2.x - p0.x) * tension;
    const c1y = p1.y + (p2.y - p0.y) * tension;
    const c2x = p2.x - (p3.x - p1.x) * tension;
    const c2y = p2.y - (p3.y - p1.y) * tension;

    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return `${d} Z`;
}

function buildOpenPolylineSvgPath(pxPoints: Array<{ x: number; y: number }>): string {
  if (pxPoints.length === 0) return '';
  let d = `M ${pxPoints[0].x.toFixed(1)} ${pxPoints[0].y.toFixed(1)}`;
  for (let i = 1; i < pxPoints.length; i++) {
    d += ` L ${pxPoints[i].x.toFixed(1)} ${pxPoints[i].y.toFixed(1)}`;
  }
  return d;
}

function shapeLabel(shape: AnnotationMode): string {
  if (shape === 'rect') return '画框';
  if (shape === 'lasso') return '划圈';
  return '点选';
}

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

  private isIgnoredStageTarget(target: EventTarget | null): boolean {
    const el = target as HTMLElement | null;
    if (!el) return true;
    return Boolean(
      el.closest('#empty-state') ||
        el.closest('.sticky-pin') ||
        el.closest('.sticky-popover') ||
        el.closest('.notes-drawer') ||
        el.closest('.agent-status-bar') ||
        el.closest('.sticky-shape-hit'),
    );
  }

  private bindEvents(): void {
    // Allow right-button drag to draw a rectangle cleanly without browser context menu.
    this.deps.stageEl.addEventListener('contextmenu', (ev: MouseEvent) => {
      if (this.deps.getPlaybackContext().loaded && !this.isIgnoredStageTarget(ev.target)) {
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
      if ((!isLeft && !isRight) || this.isIgnoredStageTarget(ev.target)) return;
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

      // Simple click (< 8px movement) -> pin sticky note.
      if (!draw.startedDragging) {
        this.openPopover({
          mode: 'create',
          shape: 'pin',
          ptsNs: draw.ptsNs,
          timecode: draw.timecode,
          normX: endPt.x,
          normY: endPt.y,
          initialText: '',
        });
        this.renderSvg();
        return;
      }

      if (draw.shape === 'rect') {
        const rect = normalizeRect(draw.start, endPt);
        const w = rect.x2 - rect.x1;
        const h = rect.y2 - rect.y1;
        if (w < 0.015 && h < 0.015) {
          this.openPopover({
            mode: 'create',
            shape: 'pin',
            ptsNs: draw.ptsNs,
            timecode: draw.timecode,
            normX: endPt.x,
            normY: endPt.y,
            initialText: '',
          });
          this.renderSvg();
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
        this.renderSvg();
        return;
      }

      // Freehand drag -> smooth into a closed smooth curve.
      draw.rawPoints.push(endPt);
      const smoothed = smoothClosedLasso(draw.rawPoints);
      const bbox = computeBoundingBox(smoothed);
      if (smoothed.length < 3 || (bbox.x2 - bbox.x1 < 0.015 && bbox.y2 - bbox.y1 < 0.015)) {
        this.openPopover({
          mode: 'create',
          shape: 'pin',
          ptsNs: draw.ptsNs,
          timecode: draw.timecode,
          normX: endPt.x,
          normY: endPt.y,
          initialText: '',
        });
        this.renderSvg();
        return;
      }

      const anchorX = (bbox.x1 + bbox.x2) * 0.5;
      const anchorY = bbox.y1;
      this.openPopover({
        mode: 'create',
        shape: 'lasso',
        ptsNs: draw.ptsNs,
        timecode: draw.timecode,
        normX: anchorX,
        normY: anchorY,
        rect: bbox,
        contour: smoothed,
        initialText: '',
      });
      this.renderSvg();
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

  private normalizedToStagePx(normX: number, normY: number): { x: number; y: number } {
    const anchor = this.getAnchorRect();
    return {
      x: anchor.x + normX * anchor.width,
      y: anchor.y + normY * anchor.height,
    };
  }

  private openPopover(state: DraftPopoverState): void {
    this.closePopover();
    this.popoverState = state;

    const pop = document.createElement('div');
    pop.className = 'sticky-popover';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', '编辑意见便利贴');

    const noteNumber =
      state.mode === 'edit' && state.noteId
        ? Math.max(1, this.notes.findIndex((n) => n.id === state.noteId) + 1)
        : this.notes.length + 1;

    let geoText: string;
    if (state.rect && (state.shape === 'rect' || state.shape === 'lasso')) {
      const cx = Math.round(((state.rect.x1 + state.rect.x2) / 2) * 100);
      const cy = Math.round(((state.rect.y1 + state.rect.y2) / 2) * 100);
      const rw = Math.round((state.rect.x2 - state.rect.x1) * 100);
      const rh = Math.round((state.rect.y2 - state.rect.y1) * 100);
      geoText = `${shapeLabel(state.shape)} · 中心(${cx}%,${cy}%) ${rw}%×${rh}%`;
    } else {
      const pctX = Math.round(state.normX * 100);
      const pctY = Math.round(state.normY * 100);
      geoText = `点选 · (${pctX}%, ${pctY}%)`;
    }

    pop.innerHTML = `
      <div class="sticky-popover-header">
        <span class="sticky-popover-meta">#${noteNumber} · ${state.timecode} · ${geoText}</span>
        <button type="button" class="sticky-close-btn" aria-label="关闭">×</button>
      </div>
      <textarea class="sticky-textarea" rows="3" placeholder="输入编辑意见…（Enter 记录，Shift+Enter 换行）"></textarea>
      <div class="sticky-popover-actions">
        ${state.mode === 'edit' ? '<button type="button" class="sticky-btn sticky-btn-danger" data-action="delete">删除</button>' : '<span></span>'}
        <div class="sticky-popover-actions-right">
          <button type="button" class="sticky-btn" data-action="cancel">取消</button>
          <button type="button" class="sticky-btn sticky-btn-primary" data-action="save">记录</button>
        </div>
      </div>
    `;

    const textarea = pop.querySelector('.sticky-textarea') as HTMLTextAreaElement;
    textarea.value = state.initialText;

    const saveCurrent = () => {
      const text = textarea.value.trim();
      if (!text) {
        textarea.focus();
        return;
      }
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
    };

    pop.querySelector('.sticky-close-btn')?.addEventListener('click', () => this.closePopover());
    pop.querySelector('[data-action="cancel"]')?.addEventListener('click', () => this.closePopover());
    pop.querySelector('[data-action="save"]')?.addEventListener('click', saveCurrent);
    pop.querySelector('[data-action="delete"]')?.addEventListener('click', () => {
      if (state.noteId) {
        this.notes = this.notes.filter((n) => n.id !== state.noteId);
      }
      this.closePopover();
      this.notifyNotesChanged();
      this.renderAll();
    });

    textarea.addEventListener('keydown', (ev: KeyboardEvent) => {
      if (ev.key === 'Enter' && !ev.shiftKey) {
        ev.preventDefault();
        saveCurrent();
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        this.closePopover();
      }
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
    const stageRect = this.deps.stageEl.getBoundingClientRect();
    const { x, y } = this.normalizedToStagePx(normX, normY);
    const popW = pop.offsetWidth || 276;
    const popH = pop.offsetHeight || 156;
    const pad = 10;

    let left = x + 14;
    if (left + popW + pad > stageRect.width) {
      left = x - popW - 14;
    }
    left = Math.max(pad, Math.min(stageRect.width - popW - pad, left));

    let top = y - 16;
    if (top + popH + pad > stageRect.height) {
      top = stageRect.height - popH - pad;
    }
    top = Math.max(pad, top);

    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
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
    const parsed: ReviewStickyNote[] = [];
    for (const item of rawNotes) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Partial<ReviewStickyNote>;
      if (typeof obj.text !== 'string' || !obj.text.trim()) continue;
      parsed.push({
        id: typeof obj.id === 'string' && obj.id ? obj.id : `note-${this.nextId++}`,
        shape: obj.shape === 'rect' || obj.shape === 'lasso' ? obj.shape : 'pin',
        ptsNs: typeof obj.ptsNs === 'number' ? obj.ptsNs : 0,
        timecode: typeof obj.timecode === 'string' ? obj.timecode : '00:00:00.000',
        normX: typeof obj.normX === 'number' ? obj.normX : 0.5,
        normY: typeof obj.normY === 'number' ? obj.normY : 0.5,
        rect: obj.rect,
        contour: Array.isArray(obj.contour) ? obj.contour : undefined,
        text: obj.text,
      });
    }
    this.notes = parsed;
    if (parsed.length === 0) {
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
    const svg = this.deps.svgEl;
    svg.innerHTML = '';

    const ctx = this.deps.getPlaybackContext();
    if (!ctx.loaded) return;

    const addRectEl = (rect: NormRect, cls: string, onClick?: () => void) => {
      const tl = this.normalizedToStagePx(rect.x1, rect.y1);
      const br = this.normalizedToStagePx(rect.x2, rect.y2);
      const el = document.createElementNS(SVG_NS, 'rect');
      el.setAttribute('x', tl.x.toFixed(1));
      el.setAttribute('y', tl.y.toFixed(1));
      el.setAttribute('width', Math.max(1, br.x - tl.x).toFixed(1));
      el.setAttribute('height', Math.max(1, br.y - tl.y).toFixed(1));
      el.setAttribute('rx', '4');
      el.setAttribute('class', cls);
      if (onClick) {
        el.addEventListener('click', (ev) => {
          ev.stopPropagation();
          onClick();
        });
      }
      svg.appendChild(el);
    };

    const addClosedCurveEl = (contour: NormPoint[], cls: string, onClick?: () => void) => {
      const pxPts = contour.map((p) => this.normalizedToStagePx(p.x, p.y));
      const d = buildClosedSmoothSvgPath(pxPts);
      if (!d) return;
      const el = document.createElementNS(SVG_NS, 'path');
      el.setAttribute('d', d);
      el.setAttribute('class', cls);
      if (onClick) {
        el.addEventListener('click', (ev) => {
          ev.stopPropagation();
          onClick();
        });
      }
      svg.appendChild(el);
    };

    // 1. Committed rect & lasso shapes.
    this.notes.forEach((note) => {
      const openEdit = () => {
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
      };

      if (note.shape === 'rect' && note.rect) {
        addRectEl(note.rect, 'sticky-shape sticky-shape-hit', openEdit);
      } else if (note.shape === 'lasso' && note.contour && note.contour.length >= 3) {
        addClosedCurveEl(note.contour, 'sticky-shape sticky-shape-hit', openEdit);
      }
    });

    // 2. Pending (popover open, not yet saved) shape preview.
    if (this.popoverState && this.popoverState.mode === 'create') {
      if (this.popoverState.shape === 'rect' && this.popoverState.rect) {
        addRectEl(this.popoverState.rect, 'sticky-shape sticky-shape-draft');
      } else if (
        this.popoverState.shape === 'lasso' &&
        this.popoverState.contour &&
        this.popoverState.contour.length >= 3
      ) {
        addClosedCurveEl(this.popoverState.contour, 'sticky-shape sticky-shape-draft');
      }
    }

    // 3. Active in-progress drag preview.
    if (this.activeDraw && this.activeDraw.startedDragging) {
      if (this.activeDraw.shape === 'rect') {
        const rect = normalizeRect(this.activeDraw.start, this.activeDraw.current);
        addRectEl(rect, 'sticky-shape sticky-shape-active');
      } else if (this.activeDraw.rawPoints.length >= 2) {
        const pxPts = this.activeDraw.rawPoints.map((p) => this.normalizedToStagePx(p.x, p.y));
        const d = buildOpenPolylineSvgPath(pxPts);
        const path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute('d', d);
        path.setAttribute('class', 'sticky-lasso-live');
        svg.appendChild(path);
      }
    }
  }

  private renderPins(): void {
    const existingPins = this.deps.layerEl.querySelectorAll('.sticky-pin');
    existingPins.forEach((el) => el.remove());

    const ctx = this.deps.getPlaybackContext();
    if (!ctx.loaded) return;

    this.notes.forEach((note, idx) => {
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = `sticky-pin sticky-pin-${note.shape}`;
      pin.textContent = String(idx + 1);
      pin.title = `#${idx + 1} [${shapeLabel(note.shape)} · ${note.timecode}] ${note.text}`;
      const { x, y } = this.normalizedToStagePx(note.normX, note.normY);
      pin.style.left = `${Math.round(x)}px`;
      pin.style.top = `${Math.round(y)}px`;

      pin.addEventListener('click', (ev: MouseEvent) => {
        ev.stopPropagation();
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
      });

      this.deps.layerEl.appendChild(pin);
    });
  }

  private renderScrubberMarkers(): void {
    this.deps.scrubberMarkersEl.innerHTML = '';
    const { durationNs } = this.deps.getPlaybackContext();
    if (durationNs <= 0 || this.notes.length === 0) return;

    this.notes.forEach((note, idx) => {
      const dot = document.createElement('span');
      dot.className = 'scrubber-note-dot';
      const pct = Math.min(100, Math.max(0, (note.ptsNs / durationNs) * 100));
      dot.style.left = `${pct}%`;
      dot.title = `#${idx + 1} [${shapeLabel(note.shape)} · ${note.timecode}] ${note.text}`;
      this.deps.scrubberMarkersEl.appendChild(dot);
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
    if (!this.drawerOpen || this.notes.length === 0) {
      this.deps.notesDrawerEl.hidden = true;
      this.deps.notesDrawerEl.innerHTML = '';
      return;
    }

    this.deps.notesDrawerEl.hidden = false;
    this.deps.notesDrawerEl.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'notes-drawer-header';
    header.innerHTML = `
      <span>已记录的修改意见 (${this.notes.length})</span>
      <button type="button" class="sticky-btn sticky-btn-danger" data-action="clear-all">清空</button>
    `;
    header.querySelector('[data-action="clear-all"]')?.addEventListener('click', () => {
      this.notes = [];
      this.drawerOpen = false;
      this.closePopover();
      this.notifyNotesChanged();
      this.renderAll();
    });
    this.deps.notesDrawerEl.appendChild(header);

    const list = document.createElement('div');
    list.className = 'notes-drawer-list';
    this.notes.forEach((note, idx) => {
      const item = document.createElement('div');
      item.className = 'notes-drawer-item';

      const body = document.createElement('button');
      body.type = 'button';
      body.className = 'notes-drawer-item-body';
      body.innerHTML = `
        <span class="notes-drawer-badge">#${idx + 1}</span>
        <span class="notes-drawer-kind">${shapeLabel(note.shape)}</span>
        <span class="notes-drawer-tc">${note.timecode}</span>
        <span class="notes-drawer-text"></span>
      `;
      (body.querySelector('.notes-drawer-text') as HTMLElement).textContent = note.text;
      body.addEventListener('click', () => {
        this.deps.onSeekTo(note.ptsNs);
        this.drawerOpen = false;
        this.renderDrawer();
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'sticky-close-btn';
      del.textContent = '×';
      del.title = '删除';
      del.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.notes = this.notes.filter((n) => n.id !== note.id);
        if (this.notes.length === 0) {
          this.drawerOpen = false;
        }
        this.notifyNotesChanged();
        this.renderAll();
      });

      item.appendChild(body);
      item.appendChild(del);
      list.appendChild(item);
    });
    this.deps.notesDrawerEl.appendChild(list);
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

export function formatTriggerPromptForAgent(notes: ReviewStickyNote[], draftPath: string): string {
  const filePart = draftPath ? `（${draftPath}）` : '';
  return `请获取我在 YACut Review Deck${filePart}中标记的 ${notes.length} 条修改意见（运行 yacut preview notes --json，若当前宿主已连接 MCP 则调用 get_review_notes），按意见重新剪辑草稿、运行 yacut validate 校验通过后重新加载预览，并清空已处理标记（yacut preview clear-notes --json 或 clear_review_notes）。`;
}

export function formatNotesForAgent(notes: ReviewStickyNote[], draftPath: string): string {
  const lines: string[] = [
    '请根据以下在 YACut 预览中标记的修改意见，重新剪辑草稿并调用 open_preview 重新加载更新后的草稿：',
  ];
  if (draftPath) {
    lines.push(`- 当前预览文件：${draftPath}`);
  }
  lines.push('');
  lines.push(`修改意见（共 ${notes.length} 条）：`);
  notes.forEach((n, idx) => {
    if (n.shape === 'rect' && n.rect) {
      const x1 = Math.round(n.rect.x1 * 100);
      const y1 = Math.round(n.rect.y1 * 100);
      const x2 = Math.round(n.rect.x2 * 100);
      const y2 = Math.round(n.rect.y2 * 100);
      const cx = Math.round(((n.rect.x1 + n.rect.x2) / 2) * 100);
      const cy = Math.round(((n.rect.y1 + n.rect.y2) / 2) * 100);
      const w = x2 - x1;
      const h = y2 - y1;
      lines.push(
        `${idx + 1}. [@${n.timecode} | 框选区域 x=${x1}%..${x2}%, y=${y1}%..${y2}% (中心 ${cx}%, ${cy}%, 尺寸 ${w}%×${h}%)] ${n.text}`,
      );
    } else if (n.shape === 'lasso' && n.rect && n.contour && n.contour.length >= 3) {
      const x1 = Math.round(n.rect.x1 * 100);
      const y1 = Math.round(n.rect.y1 * 100);
      const x2 = Math.round(n.rect.x2 * 100);
      const y2 = Math.round(n.rect.y2 * 100);
      const cx = Math.round(((n.rect.x1 + n.rect.x2) / 2) * 100);
      const cy = Math.round(((n.rect.y1 + n.rect.y2) / 2) * 100);
      const w = x2 - x1;
      const h = y2 - y1;
      const contourSample = n.contour
        .slice(0, 16)
        .map((p) => `(${Math.round(p.x * 100)}%,${Math.round(p.y * 100)}%)`)
        .join(' ');
      lines.push(
        `${idx + 1}. [@${n.timecode} | 圈选闭合区域 外接框 x=${x1}%..${x2}%, y=${y1}%..${y2}% (中心 ${cx}%, ${cy}%, 尺寸 ${w}%×${h}%); 闭合轮廓: ${contourSample}] ${n.text}`,
      );
    } else {
      const px = Math.round(n.normX * 100);
      const py = Math.round(n.normY * 100);
      lines.push(`${idx + 1}. [@${n.timecode} | 点选位置 (${px}%, ${py}%)] ${n.text}`);
    }
  });
  lines.push('');
  lines.push('请完成修改、运行 yacut validate 校验无误后，立即调用 open_preview 重新加载最新草稿。');
  return lines.join('\n');
}
