import type { VideoRectCss } from './canvas_renderer';
import type { ClipBoundsMessage, HitTestResultMessage } from './protocol';
import type { HoveredTimelineClip } from './timeline_panel';

const SVG_NS = 'http://www.w3.org/2000/svg';
const QUERY_THROTTLE_MS = 100;
const MAX_CACHE_ENTRIES = 256;
const EDGE_FLUSH_TOLERANCE_PX = 1.2;
const EDGE_INSET_PX = 1;
const PILL_HEIGHT = 18;
const PILL_PAD_X = 6;
const PILL_RADIUS = 4;
const MAX_PILL_CHARS = 36;

export interface HoverBoundsOverlayDeps {
  svgEl: SVGSVGElement;
  getVideoRectCss: () => VideoRectCss | null;
  getPtsNs: () => number;
  requestBounds: (req: {
    req_id: number;
    track_id: string;
    clip_id: string;
    pts_ns: number;
  }) => boolean;
}

interface Pt {
  x: number;
  y: number;
}

function normalizeClipTone(type: string): string {
  if (type === 'text') return 'text';
  if (type === 'graphic') return 'graphic';
  if (type === 'subtitle') return 'subtitle';
  if (type === 'effect' || type === 'adjustment') return 'effect';
  return 'video';
}

function formatPillLabel(trackId: string, clipId: string): string {
  const full = `${trackId} / ${clipId}`;
  if (full.length <= MAX_PILL_CHARS) return full;
  return `${full.slice(0, MAX_PILL_CHARS - 1)}…`;
}

function insetPointIfFlush(pt: Pt, rect: VideoRectCss): Pt {
  const minX = rect.x;
  const maxX = rect.x + rect.width;
  const minY = rect.y;
  const maxY = rect.y + rect.height;

  let x = pt.x;
  let y = pt.y;

  if (Math.abs(x - minX) < EDGE_FLUSH_TOLERANCE_PX) {
    x = minX + EDGE_INSET_PX;
  } else if (Math.abs(x - maxX) < EDGE_FLUSH_TOLERANCE_PX) {
    x = maxX - EDGE_INSET_PX;
  }

  if (Math.abs(y - minY) < EDGE_FLUSH_TOLERANCE_PX) {
    y = minY + EDGE_INSET_PX;
  } else if (Math.abs(y - maxY) < EDGE_FLUSH_TOLERANCE_PX) {
    y = maxY - EDGE_INSET_PX;
  }

  return { x, y };
}

export class HoverBoundsOverlayController {
  private readonly deps: HoverBoundsOverlayDeps;
  private hoveredClip: HoveredTimelineClip | null = null;
  private currentBounds: ClipBoundsMessage | null = null;
  private hitTestClip: HoveredTimelineClip | null = null;
  private hitTestBounds: ClipBoundsMessage | null = null;
  private nextReqId = 1;
  private activeReqId = 0;
  private readonly cache = new Map<string, ClipBoundsMessage>();
  private lastQueryPerfMs = 0;
  private throttleTimer: number | null = null;

  constructor(deps: HoverBoundsOverlayDeps) {
    this.deps = deps;
  }

  public setHoveredClip(clip: HoveredTimelineClip | null): void {
    this.hoveredClip = clip;
    this.cancelThrottleTimer();
    if (!clip) {
      this.activeReqId = 0;
      this.currentBounds = null;
      if (this.hitTestClip && this.hitTestBounds) {
        this.render(this.hitTestClip, this.hitTestBounds);
      } else {
        this.clearSvg();
      }
      return;
    }
    this.queryForCurrentPlayhead(true);
  }

  public showHitTestResult(msg: HitTestResultMessage | null): void {
    if (!msg?.hit || !msg.clip_id || !msg.corners || msg.corners.length < 3) {
      this.hitTestClip = null;
      this.hitTestBounds = null;
      if (this.hoveredClip && this.currentBounds) {
        this.render(this.hoveredClip, this.currentBounds);
      } else if (!this.hoveredClip) {
        this.clearSvg();
      }
      return;
    }

    const hitClip: HoveredTimelineClip = {
      trackId: msg.track_id,
      clipId: msg.clip_id,
      type: 'video',
      label: msg.clip_id,
      startMs: 0,
      endMs: Number.MAX_SAFE_INTEGER,
    };
    const hitBounds: ClipBoundsMessage = {
      type: 'clip_bounds',
      req_id: msg.req_id,
      track_id: msg.track_id,
      clip_id: msg.clip_id,
      pts_ns: msg.pts_ns,
      visible: true,
      corners: msg.corners,
      aabb: msg.aabb ?? null,
      anchor: msg.anchor ?? null,
      rotation_deg: msg.rotation_deg ?? 0,
    };
    this.hitTestClip = hitClip;
    this.hitTestBounds = hitBounds;

    if (!this.hoveredClip) {
      this.render(hitClip, hitBounds);
    }
  }

  public onPlayheadChange(ptsNs: number): void {
    const clip = this.hoveredClip;
    if (!clip) return;

    if (!this.isPlayheadInClip(clip, ptsNs)) {
      this.cancelThrottleTimer();
      this.activeReqId = 0;
      this.currentBounds = null;
      this.clearSvg();
      return;
    }

    const cached = this.cache.get(
      HoverBoundsOverlayController.cacheKey(clip.trackId, clip.clipId, ptsNs),
    );
    if (cached) {
      this.cancelThrottleTimer();
      this.activeReqId = 0;
      this.applyBounds(cached);
      return;
    }

    const elapsed = performance.now() - this.lastQueryPerfMs;
    if (elapsed >= QUERY_THROTTLE_MS) {
      this.cancelThrottleTimer();
      this.queryForCurrentPlayhead(false);
    } else if (this.throttleTimer === null) {
      const waitMs = Math.max(10, Math.ceil(QUERY_THROTTLE_MS - elapsed));
      this.throttleTimer = window.setTimeout(() => {
        this.throttleTimer = null;
        if (this.hoveredClip) {
          this.queryForCurrentPlayhead(false);
        }
      }, waitMs);
    }
  }

  public handleClipBounds(msg: ClipBoundsMessage): void {
    const key = HoverBoundsOverlayController.cacheKey(msg.track_id, msg.clip_id, msg.pts_ns);
    this.putCache(key, msg);

    const clip = this.hoveredClip;
    if (
      !clip ||
      msg.req_id !== this.activeReqId ||
      msg.track_id !== clip.trackId ||
      msg.clip_id !== clip.clipId
    ) {
      return;
    }

    if (!this.isPlayheadInClip(clip, this.deps.getPtsNs())) {
      this.currentBounds = null;
      this.clearSvg();
      return;
    }

    this.applyBounds(msg);
  }

  public reposition(): void {
    if (this.hoveredClip && this.currentBounds) {
      this.render(this.hoveredClip, this.currentBounds);
      return;
    }
    if (this.hitTestClip && this.hitTestBounds) {
      this.render(this.hitTestClip, this.hitTestBounds);
    }
  }

  public clearCache(): void {
    this.cache.clear();
    this.cancelThrottleTimer();
    this.activeReqId = 0;
    this.currentBounds = null;
    this.hitTestClip = null;
    this.hitTestBounds = null;
    this.clearSvg();
  }

  public dispose(): void {
    this.cancelThrottleTimer();
    this.cache.clear();
    this.hoveredClip = null;
    this.currentBounds = null;
    this.hitTestClip = null;
    this.hitTestBounds = null;
    this.activeReqId = 0;
    this.clearSvg();
  }

  private static cacheKey(trackId: string, clipId: string, ptsNs: number): string {
    return `${trackId}/${clipId}@${Math.round(ptsNs / 1_000_000)}`;
  }

  private putCache(key: string, msg: ClipBoundsMessage): void {
    if (this.cache.size >= MAX_CACHE_ENTRIES && !this.cache.has(key)) {
      const oldest = this.cache.keys().next().value;
      if (oldest !== undefined) {
        this.cache.delete(oldest);
      }
    }
    this.cache.set(key, msg);
  }

  private isPlayheadInClip(clip: HoveredTimelineClip, ptsNs: number): boolean {
    const ptsMs = ptsNs / 1_000_000;
    return ptsMs >= clip.startMs && ptsMs <= clip.endMs;
  }

  private queryForCurrentPlayhead(clearPreviousOnMiss: boolean): void {
    const clip = this.hoveredClip;
    if (!clip) return;

    const ptsNs = this.deps.getPtsNs();
    if (!this.isPlayheadInClip(clip, ptsNs)) {
      this.activeReqId = 0;
      this.currentBounds = null;
      this.clearSvg();
      return;
    }

    const key = HoverBoundsOverlayController.cacheKey(clip.trackId, clip.clipId, ptsNs);
    const cached = this.cache.get(key);
    if (cached) {
      this.activeReqId = 0;
      this.applyBounds(cached);
      return;
    }

    if (clearPreviousOnMiss) {
      this.currentBounds = null;
      this.clearSvg();
    }

    const reqId = this.nextReqId++;
    this.activeReqId = reqId;
    this.lastQueryPerfMs = performance.now();
    this.deps.requestBounds({
      req_id: reqId,
      track_id: clip.trackId,
      clip_id: clip.clipId,
      pts_ns: Math.round(ptsNs),
    });
  }

  private applyBounds(msg: ClipBoundsMessage): void {
    const clip = this.hoveredClip;
    if (!clip || !msg.visible || msg.clipped_empty || !msg.corners || msg.corners.length < 3) {
      this.currentBounds = null;
      this.clearSvg();
      return;
    }
    this.currentBounds = msg;
    this.render(clip, msg);
  }

  private render(clip: HoveredTimelineClip, bounds: ClipBoundsMessage): void {
    const rect = this.deps.getVideoRectCss();
    if (!rect || rect.width <= 1 || rect.height <= 1) {
      this.clearSvg();
      return;
    }

    const toStagePx = (normX: number, normY: number): Pt => ({
      x: rect.x + normX * rect.width,
      y: rect.y + normY * rect.height,
    });

    const pts = bounds.corners.map((c) => insetPointIfFlush(toStagePx(c.x, c.y), rect));
    if (pts.length < 3) {
      this.clearSvg();
      return;
    }

    this.deps.svgEl.innerHTML = '';

    const group = document.createElementNS(SVG_NS, 'g');
    group.setAttribute('class', 'hover-bounds-group');
    group.setAttribute('data-clip-type', normalizeClipTone(clip.type));

    // 1. Rotated OBB polygon.
    const poly = document.createElementNS(SVG_NS, 'polygon');
    poly.setAttribute('class', 'hover-bounds-poly');
    poly.setAttribute('points', pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));
    group.appendChild(poly);

    // 2. Corner bracket ticks along adjacent OBB edges.
    let minEdgeLen = Number.POSITIVE_INFINITY;
    for (let i = 0; i < pts.length; i += 1) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      minEdgeLen = Math.min(minEdgeLen, Math.hypot(b.x - a.x, b.y - a.y));
    }
    const tickLen = Math.min(12, Math.max(4, minEdgeLen * 0.22));
    if (minEdgeLen >= 8) {
      for (let i = 0; i < pts.length; i += 1) {
        const prev = pts[(i - 1 + pts.length) % pts.length];
        const curr = pts[i];
        const next = pts[(i + 1) % pts.length];

        const d1 = Math.hypot(prev.x - curr.x, prev.y - curr.y);
        const d2 = Math.hypot(next.x - curr.x, next.y - curr.y);
        if (d1 < 1 || d2 < 1) continue;

        const t1 = Math.min(tickLen, d1 * 0.45);
        const t2 = Math.min(tickLen, d2 * 0.45);
        const p1x = curr.x + ((prev.x - curr.x) / d1) * t1;
        const p1y = curr.y + ((prev.y - curr.y) / d1) * t1;
        const p2x = curr.x + ((next.x - curr.x) / d2) * t2;
        const p2y = curr.y + ((next.y - curr.y) / d2) * t2;

        const bracket = document.createElementNS(SVG_NS, 'path');
        bracket.setAttribute('class', 'hover-bounds-bracket');
        bracket.setAttribute(
          'd',
          `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} L ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} L ${p2x.toFixed(1)} ${p2y.toFixed(1)}`,
        );
        group.appendChild(bracket);
      }
    }

    // 3. Subtle anchor crosshair.
    if (bounds.anchor) {
      const anchor = toStagePx(bounds.anchor.x, bounds.anchor.y);
      const arm = 5.5;
      const hLine = document.createElementNS(SVG_NS, 'line');
      hLine.setAttribute('class', 'hover-bounds-anchor-line');
      hLine.setAttribute('x1', (anchor.x - arm).toFixed(1));
      hLine.setAttribute('y1', anchor.y.toFixed(1));
      hLine.setAttribute('x2', (anchor.x + arm).toFixed(1));
      hLine.setAttribute('y2', anchor.y.toFixed(1));

      const vLine = document.createElementNS(SVG_NS, 'line');
      vLine.setAttribute('class', 'hover-bounds-anchor-line');
      vLine.setAttribute('x1', anchor.x.toFixed(1));
      vLine.setAttribute('y1', (anchor.y - arm).toFixed(1));
      vLine.setAttribute('x2', anchor.x.toFixed(1));
      vLine.setAttribute('y2', (anchor.y + arm).toFixed(1));

      const dot = document.createElementNS(SVG_NS, 'circle');
      dot.setAttribute('class', 'hover-bounds-anchor-dot');
      dot.setAttribute('cx', anchor.x.toFixed(1));
      dot.setAttribute('cy', anchor.y.toFixed(1));
      dot.setAttribute('r', '2.2');

      group.append(hLine, vLine, dot);
    }

    // 4. Compact top-left pill label (`trackId / clipId`).
    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
    }

    const labelText = formatPillLabel(clip.trackId, clip.clipId);
    const pillBg = document.createElementNS(SVG_NS, 'rect');
    pillBg.setAttribute('class', 'hover-bounds-pill-bg');
    pillBg.setAttribute('height', String(PILL_HEIGHT));
    pillBg.setAttribute('rx', String(PILL_RADIUS));

    const pillText = document.createElementNS(SVG_NS, 'text');
    pillText.setAttribute('class', 'hover-bounds-pill-text');
    pillText.textContent = labelText;

    group.append(pillBg, pillText);
    this.deps.svgEl.appendChild(group);

    let textWidth = 0;
    try {
      textWidth = pillText.getComputedTextLength();
    } catch {
      textWidth = 0;
    }
    if (!Number.isFinite(textWidth) || textWidth <= 0) {
      textWidth = labelText.length * 6.5;
    }
    const pillW = Math.ceil(textWidth + PILL_PAD_X * 2);

    let pillX = minX;
    let pillY = minY - PILL_HEIGHT - 4;
    if (pillY < rect.y + 4) {
      pillY = minY + 6;
      pillX = minX + 6;
    }
    const maxPillX = rect.x + rect.width - pillW - 4;
    const minPillX = rect.x + 4;
    pillX = maxPillX >= minPillX ? Math.max(minPillX, Math.min(maxPillX, pillX)) : minPillX;

    const maxPillY = rect.y + rect.height - PILL_HEIGHT - 4;
    const minPillY = rect.y + 4;
    pillY = maxPillY >= minPillY ? Math.max(minPillY, Math.min(maxPillY, pillY)) : minPillY;

    pillBg.setAttribute('x', pillX.toFixed(1));
    pillBg.setAttribute('y', pillY.toFixed(1));
    pillBg.setAttribute('width', String(pillW));

    pillText.setAttribute('x', (pillX + PILL_PAD_X).toFixed(1));
    pillText.setAttribute('y', (pillY + PILL_HEIGHT * 0.5).toFixed(1));
  }

  private clearSvg(): void {
    this.deps.svgEl.innerHTML = '';
  }

  private cancelThrottleTimer(): void {
    if (this.throttleTimer !== null) {
      window.clearTimeout(this.throttleTimer);
      this.throttleTimer = null;
    }
  }
}
