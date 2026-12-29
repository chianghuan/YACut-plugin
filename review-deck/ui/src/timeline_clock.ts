/**
 * Monotonic 60fps playhead clock with post-scrub settle lock.
 * Shared by both the collapsed scrubber and the expanded multi-track timeline.
 * During playback, syncs solely from video `frame` PTS (ignoring 100ms audio-clock `state`)
 * so both progress indicators glide smoothly in lockstep without jitter.
 */
export class TimelinePlayheadClock {
  private readonly listeners = new Set<(ptsNs: number) => void>();
  private ptsNs = 0;
  private durationMs = 0;
  private playing = false;
  private scrubbing = false;
  private scrubLockUntil = 0;
  private scrubTargetNs = 0;
  private anchorPtsNs = 0;
  private anchorPerfMs = 0;
  private rafId: number | null = null;

  public onPtsChange(fn: (ptsNs: number) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    for (const fn of this.listeners) {
      fn(this.ptsNs);
    }
  }

  public get currentPtsNs(): number {
    return this.ptsNs;
  }

  public get currentDurationMs(): number {
    return this.durationMs;
  }

  public get isPlaying(): boolean {
    return this.playing;
  }

  public setDurationMs(durationMs: number): void {
    this.durationMs = Math.max(0, durationMs);
  }

  public beginScrub(ptsNs: number): void {
    this.scrubbing = true;
    this.stopRaf();
    this.ptsNs = Math.max(0, ptsNs);
    this.emit();
  }

  public updateScrub(ptsNs: number): void {
    this.ptsNs = Math.max(0, ptsNs);
    this.emit();
  }

  public endScrub(ptsNs: number, resumeIfPlaying: boolean, lockMs = 1000): void {
    this.scrubbing = false;
    this.jumpTo(ptsNs, lockMs);
    if (this.playing && resumeIfPlaying) {
      this.anchorPtsNs = this.ptsNs;
      this.anchorPerfMs = performance.now();
      this.startRaf();
    }
  }

  public jumpTo(ptsNs: number, lockMs = 300): void {
    const clamped = Math.max(0, ptsNs);
    this.ptsNs = clamped;
    this.scrubTargetNs = clamped;
    this.scrubLockUntil = performance.now() + lockMs;
    this.emit();
  }

  public syncFromServer(
    ptsNs: number,
    opts?: { durationNs?: number; playing?: boolean; source?: 'state' | 'frame' },
  ): void {
    if (typeof opts?.durationNs === 'number' && opts.durationNs > 0) {
      this.durationMs = opts.durationNs / 1_000_000;
    }
    const wasPlaying = this.playing;
    if (typeof opts?.playing === 'boolean') {
      this.playing = opts.playing;
    }

    if (this.playing && !this.scrubbing && this.rafId === null) {
      this.anchorPtsNs = this.ptsNs;
      this.anchorPerfMs = performance.now();
      this.startRaf();
    } else if (!this.playing && wasPlaying) {
      this.stopRaf();
    }

    if (this.scrubbing) return;
    if (this.playing && opts?.source === 'state') return;

    const clamped = Math.max(0, ptsNs);
    const now = performance.now();
    if (now < this.scrubLockUntil) {
      if (
        Math.abs(clamped - this.scrubTargetNs) <= 100_000_000 ||
        (!wasPlaying && this.playing && opts?.source === 'frame')
      ) {
        this.scrubLockUntil = 0;
      } else {
        return;
      }
    }

    if (this.playing) {
      const predicted = this.anchorPtsNs + (now - this.anchorPerfMs) * 1_000_000;
      if (Math.abs(clamped - predicted) > 60_000_000) {
        this.anchorPtsNs = clamped;
        this.anchorPerfMs = now;
      }
      return;
    }

    this.ptsNs = clamped;
    this.emit();
  }

  public dispose(): void {
    this.stopRaf();
    this.listeners.clear();
  }

  private startRaf(): void {
    if (this.rafId !== null) return;
    const step = () => {
      if (!this.playing || this.scrubbing) {
        this.rafId = null;
        return;
      }
      const now = performance.now();
      const maxNs = this.durationMs * 1_000_000;
      const next = this.anchorPtsNs + (now - this.anchorPerfMs) * 1_000_000;
      this.ptsNs = maxNs > 0 ? Math.min(maxNs, Math.max(0, next)) : Math.max(0, next);
      this.emit();
      this.rafId = window.requestAnimationFrame(step);
    };
    this.rafId = window.requestAnimationFrame(step);
  }

  private stopRaf(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
