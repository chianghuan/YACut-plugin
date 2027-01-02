import type { DecodedFrame } from './protocol';

export interface VideoRectCss {
  x: number;
  y: number;
  width: number;
  height: number;
}

export class CanvasRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly resizeObserver: ResizeObserver;
  private cssWidth = 0;
  private cssHeight = 0;
  private dpr = 1;
  private videoRectCss: VideoRectCss | null = null;
  private onLayoutChange: (() => void) | null = null;

  private decoding = false;
  private pendingFrame: DecodedFrame | null = null;
  private lastBitmap: ImageBitmap | null = null;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    // Use alpha: true so the non-video stage area shows the distinct neutral matte backdrop.
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) {
      throw new Error('Failed to acquire 2D canvas context');
    }
    this.ctx = ctx;

    this.resizeObserver = new ResizeObserver(() => {
      // Synchronous redraw using the cached ImageBitmap prevents any blank frame / flicker during resize.
      this.redrawSynchronously();
    });
    this.resizeObserver.observe(canvas);
    this.syncCanvasSize();
  }

  private syncCanvasSize(): boolean {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    this.cssWidth = rect.width;
    this.cssHeight = rect.height;
    this.dpr = dpr;

    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
      return true;
    }
    return false;
  }

  public enqueueFrame(frame: DecodedFrame): void {
    if (this.disposed) return;
    if (this.decoding) {
      // Drop-oldest single-slot queue so decoding never falls behind.
      this.pendingFrame = frame;
      return;
    }
    void this.processFrame(frame);
  }

  private async processFrame(frame: DecodedFrame): Promise<void> {
    this.decoding = true;
    try {
      let current: DecodedFrame | null = frame;
      while (current && !this.disposed) {
        await this.decodeAndCommit(current.jpegBytes);
        current = this.pendingFrame;
        this.pendingFrame = null;
      }
    } finally {
      this.decoding = false;
    }
  }

  private async decodeAndCommit(jpegBytes: Uint8Array): Promise<void> {
    if (jpegBytes.byteLength === 0 || this.disposed) return;

    const blob = new Blob([jpegBytes as BlobPart], { type: 'image/jpeg' });
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(blob);
      if (this.disposed) {
        bitmap.close();
        return;
      }
      if (bitmap.width <= 0 || bitmap.height <= 0) {
        bitmap.close();
        return;
      }
      // Replace cached bitmap and release the previous one immediately.
      if (this.lastBitmap) {
        this.lastBitmap.close();
      }
      this.lastBitmap = bitmap;
      bitmap = null;
      this.redrawSynchronously();
    } catch {
      bitmap?.close();
    }
  }

  private redrawSynchronously(): void {
    if (this.disposed) return;
    this.syncCanvasSize();
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    if (cw <= 0 || ch <= 0) return;

    this.ctx.clearRect(0, 0, cw, ch);

    const bitmap = this.lastBitmap;
    if (!bitmap) {
      return;
    }

    const iw = bitmap.width;
    const ih = bitmap.height;
    if (iw <= 0 || ih <= 0) return;

    // Leave breathing margins around the video frame, with extra bottom clearance so the
    // upward-protruding timeline collapse/drag handle never overlaps the bottom of the frame.
    const padX = Math.round(10 * this.dpr);
    const padTop = Math.round(10 * this.dpr);
    const padBottom = Math.round(28 * this.dpr);
    const availW = Math.max(1, cw - padX * 2);
    const availH = Math.max(1, ch - padTop - padBottom);
    const scale = Math.min(availW / iw, availH / ih);
    const drawW = Math.max(1, Math.round(iw * scale));
    const drawH = Math.max(1, Math.round(ih * scale));
    const drawX = padX + Math.floor((availW - drawW) / 2);
    const drawY = padTop + Math.floor((availH - drawH) / 2);

    // Subtle shadow + crisp frame edge around the actual video canvas.
    this.ctx.save();
    this.ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    this.ctx.shadowBlur = Math.round(14 * this.dpr);
    this.ctx.shadowOffsetY = Math.round(2 * this.dpr);
    this.ctx.fillStyle = '#000000';
    this.ctx.fillRect(drawX, drawY, drawW, drawH);
    this.ctx.restore();

    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
    this.ctx.drawImage(bitmap, drawX, drawY, drawW, drawH);

    // 1px hairline border so black video bars remain clearly distinct from the non-video stage.
    const strokeW = Math.max(1, Math.round(this.dpr));
    this.ctx.save();
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    this.ctx.lineWidth = strokeW;
    const half = strokeW / 2;
    this.ctx.strokeRect(drawX - half, drawY - half, drawW + strokeW, drawH + strokeW);
    this.ctx.restore();

    const nextRect: VideoRectCss = {
      x: drawX / this.dpr,
      y: drawY / this.dpr,
      width: drawW / this.dpr,
      height: drawH / this.dpr,
    };
    const changed =
      !this.videoRectCss ||
      Math.abs(this.videoRectCss.x - nextRect.x) > 0.5 ||
      Math.abs(this.videoRectCss.y - nextRect.y) > 0.5 ||
      Math.abs(this.videoRectCss.width - nextRect.width) > 0.5 ||
      Math.abs(this.videoRectCss.height - nextRect.height) > 0.5;
    this.videoRectCss = nextRect;
    if (changed) {
      this.onLayoutChange?.();
    }
  }

  public clear(): void {
    this.pendingFrame = null;
    if (this.lastBitmap) {
      this.lastBitmap.close();
      this.lastBitmap = null;
    }
    this.videoRectCss = null;
    this.syncCanvasSize();
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.onLayoutChange?.();
  }

  public getVideoRectCss(): VideoRectCss | null {
    return this.videoRectCss;
  }

  public hasFrame(): boolean {
    return this.lastBitmap !== null;
  }

  public captureVideoDataUrl(): string | null {
    const bitmap = this.lastBitmap;
    if (!bitmap || bitmap.width <= 0 || bitmap.height <= 0) {
      return null;
    }
    const offscreen = document.createElement('canvas');
    offscreen.width = bitmap.width;
    offscreen.height = bitmap.height;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0, bitmap.width, bitmap.height);
    try {
      return offscreen.toDataURL('image/jpeg', 0.94);
    } catch {
      return null;
    }
  }

  public setOnLayoutChange(cb: (() => void) | null): void {
    this.onLayoutChange = cb;
  }

  public getMetrics(): { cssWidth: number; cssHeight: number; dpr: number } {
    return { cssWidth: this.cssWidth, cssHeight: this.cssHeight, dpr: this.dpr };
  }

  public dispose(): void {
    this.disposed = true;
    this.pendingFrame = null;
    if (this.lastBitmap) {
      this.lastBitmap.close();
      this.lastBitmap = null;
    }
    this.resizeObserver.disconnect();
  }
}
