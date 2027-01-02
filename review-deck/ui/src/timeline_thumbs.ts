import type { TimelineMessage } from './protocol';
import { ThumbnailLoader } from './thumb_loader';

const TRACK_ROW_H = 44;
const THUMB_HEIGHT_PX = 90; // 2x Retina height for 44px video track rows
const QUANT_STEPS_MS = [50, 100, 250, 500, 1000, 2000, 4000, 8000, 16000];

function pickQuantStepMs(tileDurationMs: number): number {
  for (let i = QUANT_STEPS_MS.length - 1; i >= 0; i -= 1) {
    if (tileDurationMs >= QUANT_STEPS_MS[i] * 0.75) {
      return QUANT_STEPS_MS[i];
    }
  }
  return QUANT_STEPS_MS[0];
}

export interface VisibleThumbsContext {
  scrollEl: HTMLElement;
  viewWidth: number;
  tracksEl: HTMLElement;
  timeline: TimelineMessage;
  pxPerSec: number;
}

export interface ScheduleThumbsOptions {
  immediate?: boolean;
  throttle?: boolean;
}

/**
 * Manages throttled/debounced, viewport-virtualized thumbnail strip population,
 * lookahead prefetching, and pruning on video/image clips with zero-flicker cache hits.
 */
export class TimelineThumbnailStripRenderer {
  private readonly loader: ThumbnailLoader;
  private debounceTimer: number | null = null;
  private lastRunTs = 0;

  constructor(getOriginAndToken: () => { origin: string; token: string } | null) {
    this.loader = new ThumbnailLoader(getOriginAndToken);
  }

  public schedule(
    delayMs: number,
    getContext: () => VisibleThumbsContext | null,
    opts?: ScheduleThumbsOptions,
  ): void {
    const run = () => {
      this.debounceTimer = null;
      const ctx = getContext();
      if (ctx) {
        this.lastRunTs = performance.now();
        this.populate(ctx);
      }
    };

    if (opts?.immediate) {
      if (this.debounceTimer !== null) {
        window.clearTimeout(this.debounceTimer);
        this.debounceTimer = null;
      }
      run();
      return;
    }

    if (opts?.throttle) {
      const elapsed = performance.now() - this.lastRunTs;
      if (elapsed >= delayMs) {
        if (this.debounceTimer !== null) {
          window.clearTimeout(this.debounceTimer);
          this.debounceTimer = null;
        }
        run();
        return;
      }
      if (this.debounceTimer !== null) {
        window.clearTimeout(this.debounceTimer);
      }
      this.debounceTimer = window.setTimeout(run, Math.max(10, delayMs - elapsed));
      return;
    }

    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = window.setTimeout(run, delayMs);
  }

  public clearCache(): void {
    this.loader.clearCache();
  }

  public dispose(): void {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.loader.clearCache();
  }

  private populate({
    scrollEl,
    viewWidth,
    tracksEl,
    timeline,
    pxPerSec,
  }: VisibleThumbsContext): void {
    this.loader.bumpGeneration();

    const scrollLeft = scrollEl.scrollLeft;
    const viewW = viewWidth;
    const aspect =
      timeline.canvas && timeline.canvas.height > 0
        ? timeline.canvas.width / timeline.canvas.height
        : 16 / 9;
    const tileW = Math.max(48, Math.min(120, Math.round(TRACK_ROW_H * aspect)));
    const tileDurMs = (tileW / pxPerSec) * 1000;
    const quantMs = pickQuantStepMs(tileDurMs);
    const tolMs = tileDurMs <= 200 ? 0 : tileDurMs <= 1000 ? 250 : -1;

    const viewStartMs = Math.max(0, ((scrollLeft - tileW) / pxPerSec) * 1000);
    const viewEndMs = ((scrollLeft + viewW + tileW) / pxPerSec) * 1000;
    const viewCenterMs = ((scrollLeft + viewW * 0.5) / pxPerSec) * 1000;

    // Prefetch ~0.75 viewport widths (at least 6 tiles) on both sides to avoid blank gaps while scrolling.
    const prefetchPx = Math.max(viewW * 0.75, tileW * 6);
    const prefetchStartMs = Math.max(0, ((scrollLeft - prefetchPx) / pxPerSec) * 1000);
    const prefetchEndMs = ((scrollLeft + viewW + prefetchPx) / pxPerSec) * 1000;

    const bodyEl = scrollEl.closest<HTMLElement>('.timeline-body');
    const bodyRect = bodyEl && bodyEl.clientHeight > 0 ? bodyEl.getBoundingClientRect() : null;
    const bodyVisBottom = bodyRect && bodyEl ? bodyRect.top + bodyEl.clientHeight : 0;
    const clips = Array.from(
      tracksEl.querySelectorAll<HTMLElement>('.tl-clip-video, .tl-clip-image'),
    );
    const isVerticallyVisible = new WeakMap<HTMLElement, boolean>();
    if (bodyRect) {
      clips.forEach((clipEl) => {
        const r = clipEl.getBoundingClientRect();
        isVerticallyVisible.set(clipEl, r.bottom > bodyRect.top && r.top < bodyVisBottom);
      });
      clips.sort((a, b) => {
        const aVis = isVerticallyVisible.get(a) ? 0 : 1;
        const bVis = isVerticallyVisible.get(b) ? 0 : 1;
        return aVis - bVis;
      });
    }

    const visiblePending: Array<() => void> = [];
    const prefetchPending: Array<{ distMs: number; enqueue: () => void }> = [];

    clips.forEach((clipEl) => {
      const asset = clipEl.dataset.asset ?? '';
      if (!asset) return;
      const startMs = Number(clipEl.dataset.startMs ?? '0');
      const endMs = Number(clipEl.dataset.endMs ?? '0');
      const prefStart = Math.max(startMs, prefetchStartMs);
      const prefEnd = Math.min(endMs, prefetchEndMs);
      if (prefStart >= prefEnd) return;

      const strip = clipEl.querySelector<HTMLElement>('.tl-thumb-strip');
      if (!strip) return;

      const sourceInMs = Number(clipEl.dataset.sourceInMs ?? '0');
      const speed = Math.max(0.05, Number(clipEl.dataset.speed ?? '1'));
      const reversed = clipEl.dataset.reversed === '1';
      const clipDurMs = Math.max(1, endMs - startMs);
      const clipVertVisible = bodyRect ? (isVerticallyVisible.get(clipEl) ?? true) : true;

      const firstTile = Math.max(0, Math.floor((prefStart - startMs) / tileDurMs));
      const lastTile = Math.ceil((prefEnd - startMs) / tileDurMs);

      for (let k = firstTile; k < lastTile; k += 1) {
        const tileLeftPx = k * tileW;
        const localMs = Math.min(clipDurMs, (k + 0.5) * tileDurMs);
        const timelineMs = startMs + localMs;
        const rawSrcMs = reversed
          ? sourceInMs + (clipDurMs - localMs) * speed
          : sourceInMs + localMs * speed;
        const qSrcMs = Math.max(0, Math.round(rawSrcMs / quantMs) * quantMs);
        const slotKey = `${qSrcMs}:${tolMs}`;

        let img = strip.querySelector<HTMLImageElement>(`img[data-slot="${k}"]`);
        if (!img) {
          img = document.createElement('img');
          img.className = 'tl-thumb-tile';
          img.draggable = false;
          img.alt = '';
          img.dataset.slot = String(k);
          strip.appendChild(img);
        }
        img.style.left = `${tileLeftPx}px`;
        img.style.width = `${tileW}px`;

        if (img.dataset.loadedKey === slotKey) continue;

        const cached = this.loader.getCached(asset, qSrcMs, THUMB_HEIGHT_PX, tolMs);
        if (cached) {
          img.src = cached;
          img.dataset.loadedKey = slotKey;
          img.classList.add('is-loaded');
          continue;
        }

        const targetImg = img;
        const enqueue = () => {
          this.loader.request({
            asset,
            tMs: qSrcMs,
            height: THUMB_HEIGHT_PX,
            tolMs,
            onReady: (blobUrl) => {
              targetImg.src = blobUrl;
              targetImg.dataset.loadedKey = slotKey;
              targetImg.classList.add('is-loaded');
            },
          });
        };

        if (clipVertVisible && timelineMs >= viewStartMs && timelineMs <= viewEndMs) {
          visiblePending.push(enqueue);
        } else {
          prefetchPending.push({
            distMs: Math.abs(timelineMs - viewCenterMs) + (clipVertVisible ? 0 : 1_000_000),
            enqueue,
          });
        }
      }

      // Prune tiles outside the prefetch window (keep ±2 margin for smooth scrolling).
      strip.querySelectorAll<HTMLImageElement>('img.tl-thumb-tile').forEach((tile) => {
        const k = Number(tile.dataset.slot ?? '-1');
        if (k < firstTile - 2 || k > lastTile + 2) {
          tile.remove();
        }
      });
    });

    // Queue visible tiles first, then prefetch tiles closest to the viewport.
    for (const enqueue of visiblePending) {
      enqueue();
    }
    prefetchPending.sort((a, b) => a.distMs - b.distMs);
    for (const item of prefetchPending) {
      item.enqueue();
    }
  }
}
