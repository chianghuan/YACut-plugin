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
  tracksEl: HTMLElement;
  timeline: TimelineMessage;
  pxPerSec: number;
}

/**
 * Manages debounced, viewport-virtualized thumbnail strip population and pruning
 * on video/image clips with zero-flicker cache hits.
 */
export class TimelineThumbnailStripRenderer {
  private readonly loader: ThumbnailLoader;
  private debounceTimer: number | null = null;

  constructor(getOriginAndToken: () => { origin: string; token: string } | null) {
    this.loader = new ThumbnailLoader(getOriginAndToken);
  }

  public schedule(delayMs: number, getContext: () => VisibleThumbsContext | null): void {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null;
      const ctx = getContext();
      if (ctx) {
        this.populate(ctx);
      }
    }, delayMs);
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

  private populate({ scrollEl, tracksEl, timeline, pxPerSec }: VisibleThumbsContext): void {
    this.loader.bumpGeneration();

    const scrollLeft = scrollEl.scrollLeft;
    const viewW = scrollEl.clientWidth;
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

    const bodyEl = scrollEl.closest<HTMLElement>('.timeline-body');
    const bodyRect = bodyEl && bodyEl.clientHeight > 0 ? bodyEl.getBoundingClientRect() : null;
    const clips = Array.from(
      tracksEl.querySelectorAll<HTMLElement>('.tl-clip-video, .tl-clip-image'),
    );
    if (bodyRect) {
      clips.sort((a, b) => {
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        const aVis = ra.bottom > bodyRect.top && ra.top < bodyRect.bottom ? 0 : 1;
        const bVis = rb.bottom > bodyRect.top && rb.top < bodyRect.bottom ? 0 : 1;
        return aVis - bVis;
      });
    }

    clips.forEach((clipEl) => {
      const asset = clipEl.dataset.asset ?? '';
      if (!asset) return;
      const startMs = Number(clipEl.dataset.startMs ?? '0');
      const endMs = Number(clipEl.dataset.endMs ?? '0');
      const visStart = Math.max(startMs, viewStartMs);
      const visEnd = Math.min(endMs, viewEndMs);
      if (visStart >= visEnd) return;

      const strip = clipEl.querySelector<HTMLElement>('.tl-thumb-strip');
      if (!strip) return;

      const sourceInMs = Number(clipEl.dataset.sourceInMs ?? '0');
      const speed = Math.max(0.05, Number(clipEl.dataset.speed ?? '1'));
      const reversed = clipEl.dataset.reversed === '1';
      const clipDurMs = Math.max(1, endMs - startMs);

      const firstTile = Math.max(0, Math.floor((visStart - startMs) / tileDurMs));
      const lastTile = Math.ceil((visEnd - startMs) / tileDurMs);

      for (let k = firstTile; k < lastTile; k += 1) {
        const tileLeftPx = k * tileW;
        const localMs = Math.min(clipDurMs, (k + 0.5) * tileDurMs);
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
      }

      // Prune tiles far outside viewport (keep ±2 margin for smooth scrolling).
      strip.querySelectorAll<HTMLImageElement>('img.tl-thumb-tile').forEach((tile) => {
        const k = Number(tile.dataset.slot ?? '-1');
        if (k < firstTile - 2 || k > lastTile + 2) {
          tile.remove();
        }
      });
    });
  }
}
