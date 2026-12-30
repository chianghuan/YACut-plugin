export interface ThumbRequest {
  asset: string;
  tMs: number;
  height: number;
  tolMs: number;
  onReady: (blobUrl: string) => void;
}

const MAX_CONCURRENT = 6;
const MAX_BLOB_CACHE = 1000;

export class ThumbnailLoader {
  private readonly getOriginAndToken: () => { origin: string; token: string } | null;
  private readonly blobCache = new Map<string, string>();
  private readonly inFlight = new Map<string, Array<(url: string) => void>>();
  private queue: Array<{ key: string; req: ThumbRequest; generation: number }> = [];
  private activeCount = 0;
  private generation = 0;

  constructor(getOriginAndToken: () => { origin: string; token: string } | null) {
    this.getOriginAndToken = getOriginAndToken;
  }

  public bumpGeneration(): void {
    this.generation += 1;
    // Drop queued (not yet started) requests from stale viewports/zooms.
    this.queue = [];
  }

  public getCached(asset: string, tMs: number, height: number, tolMs: number): string | null {
    const key = this.makeKey(asset, tMs, height, tolMs);
    const hit = this.blobCache.get(key);
    if (!hit) return null;
    // Refresh LRU order.
    this.blobCache.delete(key);
    this.blobCache.set(key, hit);
    return hit;
  }

  public request(req: ThumbRequest): void {
    const key = this.makeKey(req.asset, req.tMs, req.height, req.tolMs);
    const cached = this.getCached(req.asset, req.tMs, req.height, req.tolMs);
    if (cached) {
      req.onReady(cached);
      return;
    }

    const listeners = this.inFlight.get(key);
    if (listeners) {
      listeners.push(req.onReady);
      return;
    }

    this.queue.push({ key, req, generation: this.generation });
    this.pump();
  }

  public clearCache(): void {
    this.bumpGeneration();
    for (const url of this.blobCache.values()) {
      URL.revokeObjectURL(url);
    }
    this.blobCache.clear();
  }

  private makeKey(asset: string, tMs: number, height: number, tolMs: number): string {
    return `${asset}|${tMs}|${height}|${tolMs}`;
  }

  private pump(): void {
    while (this.activeCount < MAX_CONCURRENT && this.queue.length > 0) {
      const next = this.queue.shift();
      if (!next) break;
      if (next.generation !== this.generation) continue;
      const existing = this.blobCache.get(next.key);
      if (existing) {
        next.req.onReady(existing);
        continue;
      }
      const listeners = this.inFlight.get(next.key);
      if (listeners) {
        listeners.push(next.req.onReady);
        continue;
      }
      this.startFetch(next.key, next.req);
    }
  }

  private startFetch(key: string, req: ThumbRequest): void {
    const conn = this.getOriginAndToken();
    if (!conn) return;

    this.activeCount += 1;
    this.inFlight.set(key, [req.onReady]);

    const params = new URLSearchParams({
      asset: req.asset,
      t_ms: String(Math.max(0, Math.round(req.tMs))),
      h: String(req.height),
      tol_ms: String(req.tolMs),
    });
    if (conn.token) {
      params.set('token', conn.token);
    }

    const url = `${conn.origin}/api/thumb?${params.toString()}`;
    fetch(url)
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        const callbacks = this.inFlight.get(key) ?? [];
        this.inFlight.delete(key);
        if (!blob || blob.size === 0) return;

        const blobUrl = URL.createObjectURL(blob);
        if (this.blobCache.size >= MAX_BLOB_CACHE) {
          const oldestKey = this.blobCache.keys().next().value;
          if (oldestKey !== undefined) {
            const oldestUrl = this.blobCache.get(oldestKey);
            if (oldestUrl) URL.revokeObjectURL(oldestUrl);
            this.blobCache.delete(oldestKey);
          }
        }
        this.blobCache.set(key, blobUrl);
        for (const cb of callbacks) {
          cb(blobUrl);
        }
      })
      .catch(() => {
        this.inFlight.delete(key);
      })
      .finally(() => {
        this.activeCount = Math.max(0, this.activeCount - 1);
        this.pump();
      });
  }
}
