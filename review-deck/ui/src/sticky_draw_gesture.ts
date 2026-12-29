import { computeBoundingBox, normalizeRect, smoothClosedLasso } from './lasso_geometry';
import { isIgnoredStageTarget } from './sticky_notes_renderer';
import {
  type ActiveDrawState,
  formatTimecode,
  type NormPoint,
  type NormRect,
} from './sticky_notes_types';

export interface StageDrawGestureDeps {
  stageEl: HTMLElement;
  isLoaded: () => boolean;
  getPlaybackPtsAndPlaying: () => { ptsNs: number; playing: boolean };
  toNormalized: (clientX: number, clientY: number) => NormPoint;
  /** Return true if a floating panel/popover was dismissed and this pointerdown should NOT start drawing. */
  onDismissOpenPanels?: () => boolean;
  onBeforeStart: (wasPlaying: boolean) => void;
  onActiveDrawChange: (draw: ActiveDrawState | null) => void;
  onCompletePin: (ptsNs: number, timecode: string, pt: NormPoint) => void;
  onCompleteRect: (ptsNs: number, timecode: string, rect: NormRect) => void;
  onCompleteLasso: (ptsNs: number, timecode: string, bbox: NormRect, contour: NormPoint[]) => void;
}

/**
 * Direct mouse gestures on the preview stage (zero mode buttons):
 * - Left click (< 8px drag) -> pin
 * - Left drag -> rectangle box
 * - Right drag (or Shift+Left drag) -> smoothed closed curve
 */
export class StageDrawGestureController {
  private readonly deps: StageDrawGestureDeps;
  private activeDraw: ActiveDrawState | null = null;

  constructor(deps: StageDrawGestureDeps) {
    this.deps = deps;
    this.bindEvents();
  }

  public get currentDraw(): ActiveDrawState | null {
    return this.activeDraw;
  }

  public cancel(): boolean {
    if (!this.activeDraw) return false;
    this.activeDraw = null;
    this.deps.onActiveDrawChange(null);
    return true;
  }

  private bindEvents(): void {
    this.deps.stageEl.addEventListener('contextmenu', (ev: MouseEvent) => {
      if (this.deps.isLoaded() && !isIgnoredStageTarget(ev.target)) {
        ev.preventDefault();
      }
    });

    this.deps.stageEl.addEventListener('pointerdown', (ev: PointerEvent) => {
      const isLeft = ev.button === 0;
      const isRight = ev.button === 2;
      if ((!isLeft && !isRight) || isIgnoredStageTarget(ev.target)) return;
      if (!this.deps.isLoaded()) return;

      if (this.deps.onDismissOpenPanels?.()) {
        ev.preventDefault();
        return;
      }

      ev.preventDefault();
      const { ptsNs, playing } = this.deps.getPlaybackPtsAndPlaying();
      this.deps.onBeforeStart(playing);

      const start = this.deps.toNormalized(ev.clientX, ev.clientY);
      const shape: 'rect' | 'lasso' = isRight || ev.shiftKey ? 'lasso' : 'rect';
      this.activeDraw = {
        pointerId: ev.pointerId,
        shape,
        startedDragging: false,
        startClientX: ev.clientX,
        startClientY: ev.clientY,
        ptsNs,
        timecode: formatTimecode(ptsNs),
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

      const pt = this.deps.toNormalized(ev.clientX, ev.clientY);
      this.activeDraw.current = pt;
      if (this.activeDraw.shape === 'lasso') {
        const last = this.activeDraw.rawPoints[this.activeDraw.rawPoints.length - 1];
        if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 0.004) {
          this.activeDraw.rawPoints.push(pt);
        }
      }
      this.deps.onActiveDrawChange(this.activeDraw);
    });

    const finishDraw = (ev: PointerEvent) => {
      if (!this.activeDraw || ev.pointerId !== this.activeDraw.pointerId) return;
      const draw = this.activeDraw;
      this.activeDraw = null;
      this.deps.onActiveDrawChange(null);
      try {
        if (this.deps.stageEl.hasPointerCapture(ev.pointerId)) {
          this.deps.stageEl.releasePointerCapture(ev.pointerId);
        }
      } catch {
        // Ignore.
      }

      const endPt = this.deps.toNormalized(ev.clientX, ev.clientY);
      draw.current = endPt;

      if (!draw.startedDragging) {
        if (ev.button === 0) {
          this.deps.onCompletePin(draw.ptsNs, draw.timecode, endPt);
        }
        return;
      }

      if (draw.shape === 'rect') {
        const rect = normalizeRect(draw.start, endPt);
        if (rect.x2 - rect.x1 < 0.015 && rect.y2 - rect.y1 < 0.015) {
          this.deps.onCompletePin(draw.ptsNs, draw.timecode, endPt);
          return;
        }
        this.deps.onCompleteRect(draw.ptsNs, draw.timecode, rect);
        return;
      }

      draw.rawPoints.push(endPt);
      const smoothed = smoothClosedLasso(draw.rawPoints);
      const bbox = computeBoundingBox(smoothed);
      if (smoothed.length < 3 || (bbox.x2 - bbox.x1 < 0.015 && bbox.y2 - bbox.y1 < 0.015)) {
        this.deps.onCompletePin(draw.ptsNs, draw.timecode, endPt);
        return;
      }
      this.deps.onCompleteLasso(draw.ptsNs, draw.timecode, bbox, smoothed);
    };

    this.deps.stageEl.addEventListener('pointerup', finishDraw);
    this.deps.stageEl.addEventListener('pointercancel', () => {
      this.cancel();
    });
  }
}
