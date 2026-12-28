import type { NormPoint, NormRect } from './sticky_notes_types';

export function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

export function normalizeRect(a: NormPoint, b: NormPoint): NormRect {
  return {
    x1: clamp01(Math.min(a.x, b.x)),
    y1: clamp01(Math.min(a.y, b.y)),
    x2: clamp01(Math.max(a.x, b.x)),
    y2: clamp01(Math.max(a.y, b.y)),
  };
}

export function computeBoundingBox(pts: NormPoint[]): NormRect {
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
 * Resample & lightly smooth a freehand trajectory into a clean closed loop
 * with 10..20 evenly spaced control points (eliminating hand jitter).
 */
export function smoothClosedLasso(raw: NormPoint[]): NormPoint[] {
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
export function buildClosedSmoothSvgPath(pxPoints: Array<{ x: number; y: number }>): string {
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

export function buildOpenPolylineSvgPath(pxPoints: Array<{ x: number; y: number }>): string {
  if (pxPoints.length === 0) return '';
  let d = `M ${pxPoints[0].x.toFixed(1)} ${pxPoints[0].y.toFixed(1)}`;
  for (let i = 1; i < pxPoints.length; i++) {
    d += ` L ${pxPoints[i].x.toFixed(1)} ${pxPoints[i].y.toFixed(1)}`;
  }
  return d;
}
