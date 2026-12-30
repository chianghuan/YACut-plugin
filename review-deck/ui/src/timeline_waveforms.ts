import { TIMELINE_PAD_X } from './timeline_dom';
import type { ScheduleThumbsOptions, VisibleThumbsContext } from './timeline_thumbs';

const WAVEFORM_BINS = 1024;
const VIEWPORT_MARGIN_PX = 64;
const BAR_WIDTH_PX = 2;
const BAR_GAP_PX = 1;
const BAR_STEP_PX = BAR_WIDTH_PX + BAR_GAP_PX;

interface WaveformResponse {
  asset: string;
  duration_ms: number;
  bins: number;
  peaks: number[];
}

interface WaveformData {
  durationMs: number;
  peaks: Float32Array;
}

function isLightTheme(): boolean {
  const explicit = document.documentElement.dataset.theme;
  if (explicit === 'light') return true;
  if (explicit === 'dark') return false;
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ?? false;
}

/**
 * Fetches and renders real audio peak waveforms inside `.tl-clip-audio` clips,
 * virtualized to the visible horizontal viewport slice for high-zoom performance.
 */
export class TimelineWaveformRenderer {
  private readonly getOriginAndToken: () => { origin: string; token: string } | null;
  private readonly cache = new Map<string, WaveformData | null>();
  private readonly inflight = new Map<string, Promise<WaveformData | null>>();
  private readonly controllers = new Set<AbortController>();
  private debounceTimer: number | null = null;
  private lastRunTs = 0;
  private generation = 0;
  private lastGetContext: (() => VisibleThumbsContext | null) | null = null;

  constructor(getOriginAndToken: () => { origin: string; token: string } | null) {
    this.getOriginAndToken = getOriginAndToken;
  }

  public schedule(
    delayMs: number,
    getContext: () => VisibleThumbsContext | null,
    opts?: ScheduleThumbsOptions,
  ): void {
    this.lastGetContext = getContext;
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
    this.generation += 1;
    for (const ctrl of this.controllers) {
      ctrl.abort();
    }
    this.controllers.clear();
    this.inflight.clear();
    this.cache.clear();
  }

  public dispose(): void {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.lastGetContext = null;
    this.clearCache();
  }

  private populate({ scrollEl, viewWidth, tracksEl, pxPerSec }: VisibleThumbsContext): void {
    const audioClips = tracksEl.querySelectorAll<HTMLElement>('.tl-clip-audio');
    if (audioClips.length === 0) return;

    const scrollLeft = scrollEl.scrollLeft;
    const visStartPx = Math.max(0, scrollLeft - VIEWPORT_MARGIN_PX);
    const visEndPx = scrollLeft + viewWidth + VIEWPORT_MARGIN_PX;

    for (const clipEl of audioClips) {
      const asset = clipEl.dataset.asset ?? '';
      if (!asset) continue;

      const startMs = Number(clipEl.dataset.startMs ?? '0');
      const endMs = Number(clipEl.dataset.endMs ?? '0');
      const clipDurMs = Math.max(1, endMs - startMs);
      const clipLeftPx = TIMELINE_PAD_X + (startMs / 1000) * pxPerSec;
      const clipWidthPx = Math.max(8, (clipDurMs / 1000) * pxPerSec);

      const sliceLeftPx = Math.max(0, Math.floor(visStartPx - clipLeftPx));
      const sliceRightPx = Math.min(Math.ceil(clipWidthPx), Math.ceil(visEndPx - clipLeftPx));
      const sliceW = sliceRightPx - sliceLeftPx;
      if (sliceW <= 0) continue;

      if (this.cache.has(asset)) {
        const data = this.cache.get(asset);
        if (data) {
          this.drawClipWaveform(clipEl, data, {
            asset,
            sliceLeftPx,
            sliceW,
            clipDurMs,
            pxPerSec,
          });
        }
        continue;
      }

      const gen = this.generation;
      void this.fetchWaveform(asset, gen).then((data) => {
        if (!data || gen !== this.generation || !clipEl.isConnected) return;
        const latestCtx = this.lastGetContext?.();
        if (latestCtx) {
          this.populate(latestCtx);
        }
      });
    }
  }

  private fetchWaveform(asset: string, gen: number): Promise<WaveformData | null> {
    const existing = this.inflight.get(asset);
    if (existing) return existing;

    const conn = this.getOriginAndToken();
    if (!conn) return Promise.resolve(null);

    const url = new URL(`${conn.origin}/api/waveform`);
    url.searchParams.set('asset', asset);
    url.searchParams.set('bins', String(WAVEFORM_BINS));
    if (conn.token) {
      url.searchParams.set('token', conn.token);
    }

    const ctrl = new AbortController();
    this.controllers.add(ctrl);

    const promise = fetch(url.toString(), { signal: ctrl.signal })
      .then(async (res): Promise<WaveformData | null> => {
        if (!res.ok) return null;
        const json = (await res.json()) as Partial<WaveformResponse>;
        if (
          typeof json.duration_ms !== 'number' ||
          json.duration_ms <= 0 ||
          !Array.isArray(json.peaks) ||
          json.peaks.length === 0
        ) {
          return null;
        }
        const peaks = new Float32Array(json.peaks.length);
        for (let i = 0; i < json.peaks.length; i += 1) {
          const v = Number(json.peaks[i]);
          peaks[i] = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
        }
        return { durationMs: json.duration_ms, peaks };
      })
      .catch(() => null)
      .finally(() => {
        this.controllers.delete(ctrl);
        if (this.inflight.get(asset) === promise) {
          this.inflight.delete(asset);
        }
      })
      .then((data) => {
        if (gen === this.generation) {
          this.cache.set(asset, data);
        }
        return data;
      });

    this.inflight.set(asset, promise);
    return promise;
  }

  private drawClipWaveform(
    clipEl: HTMLElement,
    data: WaveformData,
    params: {
      asset: string;
      sliceLeftPx: number;
      sliceW: number;
      clipDurMs: number;
      pxPerSec: number;
    },
  ): void {
    const { asset, sliceLeftPx, sliceW, clipDurMs, pxPerSec } = params;
    let canvas = clipEl.querySelector<HTMLCanvasElement>(':scope > .tl-waveform-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'tl-waveform-canvas';
      const overlay = clipEl.querySelector(':scope > .tl-clip-overlay');
      if (overlay) {
        clipEl.insertBefore(canvas, overlay);
      } else {
        clipEl.appendChild(canvas);
      }
    }

    const clipH = Math.max(16, Math.round(clipEl.clientHeight || 26));
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const sourceInMs = Number(clipEl.dataset.sourceInMs ?? '0');
    const speed = Math.max(0.05, Number(clipEl.dataset.speed ?? '1'));
    const reversed = clipEl.dataset.reversed === '1';
    const light = isLightTheme();

    const waveKey = `${asset}:${sliceLeftPx}:${sliceW}:${clipH}:${pxPerSec.toFixed(2)}:${dpr.toFixed(2)}:${sourceInMs}:${speed}:${reversed ? 1 : 0}:${light ? 1 : 0}`;
    if (canvas.dataset.waveKey === waveKey) {
      return;
    }
    canvas.dataset.waveKey = waveKey;

    canvas.style.left = `${sliceLeftPx}px`;
    canvas.style.width = `${sliceW}px`;

    const targetW = Math.max(1, Math.round(sliceW * dpr));
    const targetH = Math.max(1, Math.round(clipH * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, sliceW, clipH);

    const midY = clipH * 0.5;
    const maxHalfH = Math.max(2, clipH * 0.44);
    const peaks = data.peaks;
    const peakCount = peaks.length;
    const durationMs = data.durationMs;

    // Subtle center baseline.
    ctx.fillStyle = light ? 'rgba(13, 148, 136, 0.25)' : 'rgba(45, 212, 191, 0.26)';
    ctx.fillRect(0, Math.floor(midY), sliceW, 1);

    // Symmetric mirrored vertical waveform bars aligned to clip-local grid.
    ctx.fillStyle = light ? 'rgba(13, 148, 136, 0.68)' : 'rgba(45, 212, 191, 0.72)';
    const firstBarX = Math.floor(sliceLeftPx / BAR_STEP_PX) * BAR_STEP_PX;
    const sliceEndPx = sliceLeftPx + sliceW;

    for (let barX = firstBarX; barX < sliceEndPx; barX += BAR_STEP_PX) {
      const localStartMs = (barX / pxPerSec) * 1000;
      const localEndMs = ((barX + BAR_STEP_PX) / pxPerSec) * 1000;

      const srcA = reversed
        ? sourceInMs + (clipDurMs - localEndMs) * speed
        : sourceInMs + localStartMs * speed;
      const srcB = reversed
        ? sourceInMs + (clipDurMs - localStartMs) * speed
        : sourceInMs + localEndMs * speed;

      const tMin = Math.min(srcA, srcB);
      const tMax = Math.max(srcA, srcB);
      if (tMax < 0 || tMin > durationMs) continue;

      const idx0 = Math.max(
        0,
        Math.min(peakCount - 1, Math.floor((tMin / durationMs) * peakCount)),
      );
      const idx1 = Math.max(
        idx0,
        Math.min(peakCount - 1, Math.ceil((tMax / durationMs) * peakCount) - 1),
      );

      let peak = 0;
      for (let i = idx0; i <= idx1; i += 1) {
        if (peaks[i] > peak) peak = peaks[i];
      }

      const boosted = peak > 0 ? peak ** 0.72 : 0;
      const halfH = Math.max(0.5, boosted * maxHalfH);
      ctx.fillRect(barX - sliceLeftPx, midY - halfH, BAR_WIDTH_PX, halfH * 2);
    }

    clipEl.classList.add('has-waveform');
    canvas.classList.add('is-loaded');
  }
}
