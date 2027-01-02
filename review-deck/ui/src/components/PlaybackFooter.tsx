import { ChevronDown, ChevronUp, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { msg } from '../i18n';
import {
  getCanvasOverlayToolsCopy,
  getCanvasToolsCopy,
  RATIO_KEYS,
} from '../i18n/canvas_tools_i18n';
import { getDeckRuntime } from '../runtime/deck_runtime';
import { selectHasPlayableDraft, useDeckStore } from '../store/deck_store';

export interface PlaybackFooterProps {
  /** Optional slot for mounting <TimelineShell /> inside the footer. */
  timelineSlot?: React.ReactNode;
  /** When mounted inside <TimelineShell>, omit duplicate outer footer chrome and chevron. */
  embeddedInTimelineShell?: boolean;
  /** Controlled timeline expanded state (falls back to internal state if omitted). */
  timelineExpanded?: boolean;
  onToggleTimeline?: () => void;
  /** Controlled Safe Area guide state (falls back to internal state if omitted). */
  safeAreaEnabled?: boolean;
  onToggleSafeArea?: () => void;
}

function formatTimecode(ns: number): string {
  const clampedMs = Math.max(0, Math.floor(ns / 1_000_000));
  const ms = clampedMs % 1000;
  const totalSec = Math.floor(clampedMs / 1000);
  const sec = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const min = totalMin % 60;
  const hr = Math.floor(totalMin / 60);
  const hh = String(hr).padStart(2, '0');
  const mm = String(min).padStart(2, '0');
  const ss = String(sec).padStart(2, '0');
  const mmm = String(ms).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${mmm}`;
}

const SPEED_OPTIONS: readonly number[] = [4, 3, 2, 1.5, 1.25, 1, 0.75, 0.5, 0.25];

const RES_OPTIONS = [
  { maxEdge: 0, label: null as string | null },
  { maxEdge: 1920, label: '1080p' },
  { maxEdge: 1280, label: '720p' },
  { maxEdge: 960, label: '540p' },
  { maxEdge: 640, label: '360p' },
];

const FPS_OPTIONS = [15, 24, 30, 60];

const RATIO_PRESET_DIMENSIONS: Readonly<Record<string, { width: number; height: number }>> = {
  '16:9': { width: 1920, height: 1080 },
  '9:16': { width: 1080, height: 1920 },
  '3:4': { width: 1080, height: 1440 },
  '4:5': { width: 1080, height: 1350 },
  '1:1': { width: 1080, height: 1080 },
  '2.35:1': { width: 1920, height: 816 },
  '2.39:1': { width: 1920, height: 804 },
  '1.85:1': { width: 1920, height: 1038 },
  '21:9': { width: 2520, height: 1080 },
  '4:3': { width: 1440, height: 1080 },
  '1.43:1': { width: 1544, height: 1080 },
};

type FooterPopover = 'preview' | 'ratio' | 'bg' | 'cover' | 'speed' | null;

function formatAspectRatio(w: number, h: number): string {
  if (w <= 0 || h <= 0) return '16:9';
  const r = w / h;
  if (Math.abs(r - 16 / 9) < 0.04) return '16:9';
  if (Math.abs(r - 9 / 16) < 0.04) return '9:16';
  if (Math.abs(r - 1) < 0.03) return '1:1';
  if (Math.abs(r - 4 / 3) < 0.04) return '4:3';
  if (Math.abs(r - 3 / 4) < 0.04) return '3:4';
  if (Math.abs(r - 4 / 5) < 0.04) return '4:5';
  if (Math.abs(r - 2.35) < 0.03) return '2.35:1';
  if (Math.abs(r - 2.39) < 0.03) return '2.39:1';
  if (Math.abs(r - 1.85) < 0.03) return '1.85:1';
  if (Math.abs(r - 21 / 9) < 0.06) return '21:9';
  if (Math.abs(r - 1.43) < 0.03) return '1.43:1';
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const g = gcd(w, h);
  return `${Math.round(w / g)}:${Math.round(h / g)}`;
}

export function PlaybackFooter({
  timelineSlot,
  embeddedInTimelineShell = false,
  timelineExpanded,
  onToggleTimeline,
  safeAreaEnabled,
  onToggleSafeArea,
}: PlaybackFooterProps) {
  const hasPlayableDraft = useDeckStore(selectHasPlayableDraft);
  const playbackState = useDeckStore((s) => s.serverState?.state ?? 'stopped');
  const durationNs = useDeckStore((s) => s.serverState?.duration_ns ?? 0);
  const canvasW = useDeckStore((s) => s.serverState?.width ?? 0);
  const canvasH = useDeckStore((s) => s.serverState?.height ?? 0);
  const previewW = useDeckStore((s) => s.serverState?.preview_width ?? s.serverState?.width ?? 0);
  const previewH = useDeckStore((s) => s.serverState?.preview_height ?? s.serverState?.height ?? 0);
  const previewMaxEdge = useDeckStore((s) => s.serverState?.preview_max_edge ?? 1280);
  const previewFps = useDeckStore((s) => {
    const ss = s.serverState;
    if (!ss) return 30;
    if (typeof ss.preview_fps === 'number' && ss.preview_fps > 0) return Math.round(ss.preview_fps);
    if (ss.fps > 0) return Math.round(ss.fps);
    return 30;
  });
  const serverVolume = useDeckStore((s) => s.serverState?.volume ?? 1);
  const serverMuted = useDeckStore((s) => Boolean(s.serverState?.muted));
  const serverSpeed = useDeckStore((s) => s.serverState?.speed ?? 1);
  const notes = useDeckStore((s) => s.notes);
  const locale = useDeckStore((s) => s.locale);

  const [internalTimelineExpanded, setInternalTimelineExpanded] = useState(false);
  const [internalSafeAreaEnabled, setInternalSafeAreaEnabled] = useState(false);
  const [openPopover, setOpenPopover] = useState<FooterPopover>(null);
  const [localVolume, setLocalVolume] = useState(serverVolume);

  const isTimelineExpanded = timelineExpanded ?? internalTimelineExpanded;
  const isSafeAreaEnabled = safeAreaEnabled ?? internalSafeAreaEnabled;

  // Imperative refs for 60fps scrubber + timecode updates (zero React re-renders)
  const footerRef = useRef<HTMLElement | null>(null);
  const scrubberRef = useRef<HTMLDivElement | null>(null);
  const scrubberFillRef = useRef<HTMLDivElement | null>(null);
  const scrubberThumbRef = useRef<HTMLDivElement | null>(null);
  const timecodeRef = useRef<HTMLDivElement | null>(null);
  const volumeSliderRef = useRef<HTMLInputElement | null>(null);

  const durationNsRef = useRef(durationNs);
  durationNsRef.current = durationNs;

  const isScrubbingRef = useRef(false);
  const scrubPointerIdRef = useRef<number | null>(null);
  const lastScrubSentAtRef = useRef(0);
  const pendingScrubPtsNsRef = useRef<number | null>(null);
  const scrubThrottleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setLocalVolume(serverVolume);
  }, [serverVolume]);

  const renderPlayheadImperative = useCallback((ptsNs: number) => {
    const dur = durationNsRef.current;
    const ratio = dur > 0 ? Math.min(1, Math.max(0, ptsNs / dur)) : 0;
    const pct = `${(ratio * 100).toFixed(3)}%`;
    if (scrubberFillRef.current) {
      scrubberFillRef.current.style.width = pct;
    }
    if (scrubberThumbRef.current) {
      scrubberThumbRef.current.style.left = pct;
    }
    if (scrubberRef.current) {
      scrubberRef.current.setAttribute('aria-valuenow', String(Math.round(ratio * 1000)));
    }
    if (timecodeRef.current) {
      timecodeRef.current.textContent = `${formatTimecode(ptsNs)} / ${formatTimecode(dur)}`;
    }
  }, []);

  // Subscribe to 60fps playhead clock imperatively
  useEffect(() => {
    if (!hasPlayableDraft) return;
    const runtime = getDeckRuntime();
    renderPlayheadImperative(runtime.clock.currentPtsNs);
    return runtime.clock.onPtsChange(renderPlayheadImperative);
  }, [hasPlayableDraft, renderPlayheadImperative]);

  // Also refresh displayed total duration when durationNs changes
  useEffect(() => {
    durationNsRef.current = durationNs;
    if (!hasPlayableDraft) return;
    renderPlayheadImperative(getDeckRuntime().clock.currentPtsNs);
  }, [hasPlayableDraft, durationNs, renderPlayheadImperative]);

  // Close open popover on outside pointerdown or Esc
  useEffect(() => {
    if (!openPopover) return;
    const onPointerDown = (ev: PointerEvent) => {
      const target = ev.target as Node | null;
      if (target && footerRef.current?.contains(target)) {
        const el = target instanceof Element ? target : target.parentElement;
        if (el?.closest('[data-footer-popover-root="true"]')) return;
      }
      setOpenPopover(null);
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setOpenPopover(null);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openPopover]);

  // Keyboard shortcuts: Space (play/pause), M (mute)
  useEffect(() => {
    if (!hasPlayableDraft) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      const target = ev.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        if (target === volumeSliderRef.current && ev.code === 'Space') {
          ev.preventDefault();
          getDeckRuntime().togglePlay();
        }
        return;
      }
      if (ev.code === 'Space') {
        ev.preventDefault();
        getDeckRuntime().togglePlay();
      } else if (ev.key === 'm' || ev.key === 'M') {
        ev.preventDefault();
        getDeckRuntime().toggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasPlayableDraft]);

  // Clean up scrub throttle timer on unmount
  useEffect(() => {
    return () => {
      if (scrubThrottleTimerRef.current !== null) {
        window.clearTimeout(scrubThrottleTimerRef.current);
        scrubThrottleTimerRef.current = null;
      }
    };
  }, []);

  const clearScrubThrottle = useCallback(() => {
    pendingScrubPtsNsRef.current = null;
    if (scrubThrottleTimerRef.current !== null) {
      window.clearTimeout(scrubThrottleTimerRef.current);
      scrubThrottleTimerRef.current = null;
    }
  }, []);

  const pointerToPtsNs = useCallback((clientX: number): number => {
    const el = scrubberRef.current;
    const dur = durationNsRef.current;
    if (!el || dur <= 0) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    return Math.round(ratio * dur);
  }, []);

  const sendThrottledScrubTo = useCallback(
    (ptsNs: number, immediate: boolean) => {
      const runtime = getDeckRuntime();
      const now = performance.now();
      const minIntervalMs = 33;
      if (immediate || now - lastScrubSentAtRef.current >= minIntervalMs) {
        clearScrubThrottle();
        lastScrubSentAtRef.current = now;
        runtime.scrubTo(ptsNs);
        return;
      }
      pendingScrubPtsNsRef.current = ptsNs;
      if (scrubThrottleTimerRef.current === null) {
        const wait = Math.max(1, minIntervalMs - (now - lastScrubSentAtRef.current));
        scrubThrottleTimerRef.current = window.setTimeout(() => {
          scrubThrottleTimerRef.current = null;
          if (isScrubbingRef.current && pendingScrubPtsNsRef.current !== null) {
            const next = pendingScrubPtsNsRef.current;
            pendingScrubPtsNsRef.current = null;
            lastScrubSentAtRef.current = performance.now();
            getDeckRuntime().scrubTo(next);
          }
        }, wait);
      }
    },
    [clearScrubThrottle],
  );

  const handleScrubberPointerDown = useCallback(
    (ev: React.PointerEvent<HTMLDivElement>) => {
      if (durationNsRef.current <= 0 || ev.button !== 0) return;
      ev.preventDefault();
      const runtime = getDeckRuntime();
      isScrubbingRef.current = true;
      scrubPointerIdRef.current = ev.pointerId;
      ev.currentTarget.setAttribute('data-scrubbing', 'true');
      try {
        ev.currentTarget.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore if capture unsupported
      }
      runtime.scrubBegin();
      const ptsNs = pointerToPtsNs(ev.clientX);
      runtime.clock.beginScrub(ptsNs);
      sendThrottledScrubTo(ptsNs, true);
    },
    [pointerToPtsNs, sendThrottledScrubTo],
  );

  const handleScrubberPointerMove = useCallback(
    (ev: React.PointerEvent<HTMLDivElement>) => {
      if (!isScrubbingRef.current || ev.pointerId !== scrubPointerIdRef.current) return;
      const ptsNs = pointerToPtsNs(ev.clientX);
      getDeckRuntime().clock.updateScrub(ptsNs);
      sendThrottledScrubTo(ptsNs, false);
    },
    [pointerToPtsNs, sendThrottledScrubTo],
  );

  const handleScrubberPointerEnd = useCallback(
    (ev: React.PointerEvent<HTMLDivElement>) => {
      if (!isScrubbingRef.current || ev.pointerId !== scrubPointerIdRef.current) return;
      isScrubbingRef.current = false;
      scrubPointerIdRef.current = null;
      ev.currentTarget.removeAttribute('data-scrubbing');
      try {
        if (ev.currentTarget.hasPointerCapture(ev.pointerId)) {
          ev.currentTarget.releasePointerCapture(ev.pointerId);
        }
      } catch {
        // Ignore
      }
      clearScrubThrottle();
      const ptsNs = pointerToPtsNs(ev.clientX);
      const runtime = getDeckRuntime();
      runtime.clock.endScrub(ptsNs, true, 1000);
      runtime.scrubEnd(ptsNs);
    },
    [clearScrubThrottle, pointerToPtsNs],
  );

  const handleToggleTimeline = useCallback(() => {
    if (onToggleTimeline) {
      onToggleTimeline();
    } else {
      setInternalTimelineExpanded((prev) => !prev);
    }
  }, [onToggleTimeline]);

  const handleToggleSafeArea = useCallback(() => {
    if (onToggleSafeArea) {
      onToggleSafeArea();
    } else {
      setInternalSafeAreaEnabled((prev) => {
        const next = !prev;
        window.dispatchEvent(
          new CustomEvent('yacut:toggle-safe-area', { detail: { enabled: next } }),
        );
        return next;
      });
    }
  }, [onToggleSafeArea]);

  if (!hasPlayableDraft) return null;

  const runtime = getDeckRuntime();
  const m = msg();
  const toolsCopy = getCanvasToolsCopy(locale);
  const overlayCopy = getCanvasOverlayToolsCopy(locale);

  const isPlaying = playbackState === 'playing';
  const isMutedOrZero = serverMuted || localVolume <= 0;
  const currentRatio = formatAspectRatio(canvasW, canvasH);
  const safeProfile = canvasH > canvasW ? '9:16' : '16:9';
  const safeAreaLabel = isSafeAreaEnabled
    ? safeProfile === '9:16'
      ? overlayCopy.safeArea9x16
      : overlayCopy.safeArea16x9
    : overlayCopy.safeAreaOff;

  const previewResLabel =
    previewW > 0 && previewH > 0
      ? `${previewW}×${previewH}`
      : (RES_OPTIONS.find((o) => o.maxEdge === previewMaxEdge)?.label ?? m.previewResOriginal);

  const speedLabel = `${Number(serverSpeed.toFixed(2))}x`;
  const isNonDefaultSpeed = Math.abs(serverSpeed - 1) > 1e-3;

  return (
    <footer
      ref={footerRef}
      id="controls-footer"
      data-expanded={isTimelineExpanded ? 'true' : 'false'}
      className={
        embeddedInTimelineShell
          ? 'flex shrink-0 select-none flex-col gap-1.5 px-3 pb-4 pt-1'
          : 'flex shrink-0 select-none flex-col gap-1.5 border-t border-border-primary bg-bg-secondary px-3 pb-4 pt-1.5'
      }
    >
      {/* Timeline collapse / expand chevron handle (when standalone) */}
      {!embeddedInTimelineShell && (
        <div className="flex justify-center">
          <button
            id="timeline-toggle-btn"
            type="button"
            aria-expanded={isTimelineExpanded}
            title={m.curtainTitle}
            onClick={handleToggleTimeline}
            className="inline-flex h-4 w-12 cursor-pointer items-center justify-center rounded-full border border-border-secondary bg-bg-tertiary/80 text-text-secondary transition-colors hover:border-border-primary hover:bg-bg-tertiary hover:text-text-primary"
          >
            {isTimelineExpanded ? (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      )}

      {/* Collapsed scrubber bar (60fps imperative refs) */}
      {!isTimelineExpanded && (
        <div id="scrubber-wrap" className="w-full">
          <div
            ref={scrubberRef}
            id="scrubber"
            role="slider"
            tabIndex={0}
            aria-label="Timeline"
            aria-valuemin={0}
            aria-valuemax={1000}
            aria-valuenow={0}
            onPointerDown={handleScrubberPointerDown}
            onPointerMove={handleScrubberPointerMove}
            onPointerUp={handleScrubberPointerEnd}
            onPointerCancel={handleScrubberPointerEnd}
            className="group relative flex h-[18px] cursor-pointer touch-none items-center outline-none"
          >
            <div className="relative h-1 w-full rounded-full bg-bg-tertiary transition-all group-hover:h-1.5 group-data-[scrubbing=true]:h-1.5">
              <div
                ref={scrubberFillRef}
                id="scrubber-fill"
                className="absolute inset-y-0 left-0 w-0 rounded-full bg-accent"
              />
              <div id="scrubber-markers" className="pointer-events-none absolute inset-0">
                {durationNs > 0 &&
                  notes.map((note) => {
                    const pct = Math.min(100, Math.max(0, (note.ptsNs / durationNs) * 100));
                    return (
                      <span
                        key={note.id}
                        style={{ left: `${pct.toFixed(3)}%` }}
                        className="absolute top-1/2 h-2 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-warning"
                      />
                    );
                  })}
              </div>
              <div
                ref={scrubberThumbRef}
                id="scrubber-thumb"
                className="pointer-events-none absolute left-0 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 scale-85 rounded-full border-2 border-accent bg-text-primary transition-transform group-hover:scale-110 group-data-[scrubbing=true]:scale-110"
              />
            </div>
          </div>
        </div>
      )}

      {/* Optional expanded multi-track timeline slot */}
      {isTimelineExpanded && timelineSlot}

      {/* Transport row */}
      <div className="flex items-center justify-between gap-2.5">
        {/* Left: Play/Pause + Timecode */}
        <div className="flex min-w-0 items-center gap-2">
          <button
            id="play-btn"
            type="button"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            title={m.playTitle}
            onClick={() => runtime.togglePlay()}
            className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md bg-bg-tertiary text-text-primary transition-colors hover:bg-accent hover:text-white"
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5 translate-x-[0.5px] fill-current" aria-hidden="true" />
            )}
          </button>

          <div
            ref={timecodeRef}
            id="timecode"
            className="whitespace-nowrap font-mono text-[12px] tabular-nums text-text-secondary"
          >
            {`00:00:00.000 / ${formatTimecode(durationNs)}`}
          </div>
        </div>

        {/* Center: Preview Resolution/FPS, Canvas Aspect / Bg / Cover, Safe Area */}
        <div className="flex min-w-0 items-center gap-2">
          {canvasW > 0 && canvasH > 0 && (
            <div className="relative" data-footer-popover-root="true">
              <button
                id="preview-settings-btn"
                type="button"
                aria-expanded={openPopover === 'preview'}
                title={m.previewBadgeTitle(canvasW, canvasH)}
                onClick={() => setOpenPopover((cur) => (cur === 'preview' ? null : 'preview'))}
                className={[
                  'inline-flex h-6 cursor-pointer items-center gap-1 rounded-md border px-2 font-mono text-[11px] font-medium transition-colors',
                  openPopover === 'preview'
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-border-primary bg-bg-tertiary text-text-secondary hover:text-text-primary',
                ].join(' ')}
              >
                <span>{m.previewBadge(previewResLabel, previewFps)}</span>
                <span aria-hidden="true">▾</span>
              </button>

              {openPopover === 'preview' && (
                <div
                  id="preview-settings-popover"
                  className="absolute bottom-full left-1/2 z-40 mb-2 w-[264px] -translate-x-1/2 rounded-xl border border-border-primary bg-bg-secondary p-3 shadow-2xl"
                >
                  <div className="mb-2.5 flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[12.5px] font-semibold text-text-primary">
                        {m.previewSettingsHeader}
                      </div>
                      <div className="mt-0.5 text-[11px] text-text-secondary">
                        {m.previewSettingsHint}
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={m.close}
                      onClick={() => setOpenPopover(null)}
                      className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-text-secondary hover:bg-bg-tertiary hover:text-text-primary"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mb-2.5 flex flex-col gap-1.5">
                    <span className="text-[11px] font-medium text-text-secondary">
                      {m.previewResLabel}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {RES_OPTIONS.map((opt) => {
                        const active = previewMaxEdge === opt.maxEdge;
                        return (
                          <button
                            key={opt.maxEdge}
                            type="button"
                            onClick={() => runtime.setPreviewSettings(opt.maxEdge, previewFps)}
                            className={[
                              'cursor-pointer rounded-md border px-2 py-1 text-[11px] font-medium transition-colors',
                              active
                                ? 'border-accent bg-accent/15 text-accent'
                                : 'border-border-primary bg-bg-tertiary text-text-primary hover:border-accent/60',
                            ].join(' ')}
                          >
                            {opt.label ?? m.previewResOriginal}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-medium text-text-secondary">
                      {m.previewFpsLabel}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {FPS_OPTIONS.map((f) => {
                        const active = previewFps === f;
                        return (
                          <button
                            key={f}
                            type="button"
                            onClick={() => runtime.setPreviewSettings(previewMaxEdge, f)}
                            className={[
                              'cursor-pointer rounded-md border px-2 py-1 text-[11px] font-medium transition-colors',
                              active
                                ? 'border-accent bg-accent/15 text-accent'
                                : 'border-border-primary bg-bg-tertiary text-text-primary hover:border-accent/60',
                            ].join(' ')}
                          >
                            {f} fps
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {canvasW > 0 && canvasH > 0 && (
            <div
              id="canvas-tools-group"
              data-footer-popover-root="true"
              className="relative inline-flex h-6 items-center rounded-md border border-border-primary bg-bg-tertiary p-0.5"
            >
              <button
                id="canvas-ratio-btn"
                type="button"
                onClick={() => setOpenPopover((cur) => (cur === 'ratio' ? null : 'ratio'))}
                className={[
                  'inline-flex h-5 cursor-pointer items-center gap-1 rounded px-2 text-[11px] font-medium transition-colors',
                  openPopover === 'ratio'
                    ? 'bg-accent/20 text-accent'
                    : 'text-text-secondary hover:text-text-primary',
                ].join(' ')}
              >
                <span>{currentRatio}</span>
                <span aria-hidden="true">▾</span>
              </button>
              <span className="h-3 w-px bg-border-primary" aria-hidden="true" />
              <button
                id="canvas-bg-btn"
                type="button"
                onClick={() => setOpenPopover((cur) => (cur === 'bg' ? null : 'bg'))}
                className={[
                  'inline-flex h-5 cursor-pointer items-center rounded px-2 text-[11px] font-medium transition-colors',
                  openPopover === 'bg'
                    ? 'bg-accent/20 text-accent'
                    : 'text-text-secondary hover:text-text-primary',
                ].join(' ')}
              >
                {toolsCopy.bg}
              </button>
              <span className="h-3 w-px bg-border-primary" aria-hidden="true" />
              <button
                id="canvas-cover-btn"
                type="button"
                onClick={() => setOpenPopover((cur) => (cur === 'cover' ? null : 'cover'))}
                className={[
                  'inline-flex h-5 cursor-pointer items-center rounded px-2 text-[11px] font-medium transition-colors',
                  openPopover === 'cover'
                    ? 'bg-accent/20 text-accent'
                    : 'text-text-secondary hover:text-text-primary',
                ].join(' ')}
              >
                {toolsCopy.cover}
              </button>

              {(openPopover === 'ratio' || openPopover === 'bg' || openPopover === 'cover') && (
                <div
                  id="canvas-tools-popover"
                  className="absolute bottom-full left-1/2 z-40 mb-2 w-[300px] -translate-x-1/2 rounded-xl border border-border-primary bg-bg-secondary p-3 shadow-2xl"
                >
                  {openPopover === 'ratio' ? (
                    <>
                      <div className="mb-2.5 flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[12.5px] font-semibold text-text-primary">
                            {toolsCopy.ratioTitle}
                          </div>
                          <div className="mt-0.5 text-[11px] text-text-secondary">
                            {`${toolsCopy.ratioHint} (${canvasW}×${canvasH})`}
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={m.close}
                          onClick={() => setOpenPopover(null)}
                          className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-text-secondary hover:bg-bg-tertiary hover:text-text-primary"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {RATIO_KEYS.map((ratio) => {
                          const dims = RATIO_PRESET_DIMENSIONS[ratio];
                          const active = ratio === currentRatio;
                          return (
                            <button
                              key={ratio}
                              type="button"
                              disabled={!dims}
                              title={dims ? `${dims.width}×${dims.height}` : undefined}
                              onClick={() => {
                                if (!dims) return;
                                runtime.setCanvasAspect(dims.width, dims.height);
                                setOpenPopover(null);
                              }}
                              className={[
                                'flex cursor-pointer items-center justify-between gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors disabled:cursor-default disabled:opacity-50',
                                active
                                  ? 'border-accent bg-accent/15 text-accent'
                                  : 'border-border-primary bg-bg-tertiary text-text-primary hover:border-accent/60',
                              ].join(' ')}
                            >
                              <span className="font-mono">{ratio}</span>
                              <span className="truncate text-[10px] text-text-tertiary">
                                {toolsCopy.ratioTags[ratio] ?? ''}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="mb-2.5 flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-text-primary">
                            <span>
                              {openPopover === 'bg' ? toolsCopy.bgTitle : toolsCopy.coverTitle}
                            </span>
                            <span className="rounded bg-bg-tertiary px-1.5 py-0.5 text-[10px] font-medium text-text-tertiary">
                              {toolsCopy.soon}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-text-secondary">
                            {openPopover === 'bg' ? toolsCopy.bgHint : toolsCopy.coverHint}
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={m.close}
                          onClick={() => setOpenPopover(null)}
                          className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-text-secondary hover:bg-bg-tertiary hover:text-text-primary"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(openPopover === 'bg' ? toolsCopy.bgItems : toolsCopy.coverItems).map(
                          (item) => (
                            <button
                              key={item}
                              type="button"
                              disabled
                              className="cursor-default rounded-md border border-border-secondary bg-bg-tertiary/60 px-2 py-1 text-[11px] text-text-tertiary opacity-70"
                            >
                              {item}
                            </button>
                          ),
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          <button
            id="safe-area-btn"
            type="button"
            aria-pressed={isSafeAreaEnabled}
            title={overlayCopy.safeAreaTitle}
            onClick={handleToggleSafeArea}
            className={[
              'inline-flex h-6 cursor-pointer items-center rounded-md border px-2 text-[11px] font-medium transition-colors',
              isSafeAreaEnabled
                ? 'border-accent bg-accent/15 text-accent'
                : 'border-border-primary bg-bg-tertiary text-text-secondary hover:text-text-primary',
            ].join(' ')}
          >
            {safeAreaLabel}
          </button>
        </div>

        {/* Right: Speed, Mute, Volume Slider */}
        <div className="flex min-w-0 items-center gap-2">
          <div className="relative" data-footer-popover-root="true">
            <button
              id="speed-btn"
              type="button"
              aria-haspopup="listbox"
              aria-expanded={openPopover === 'speed'}
              title="Playback Speed (0.25x – 4x)"
              onClick={() => setOpenPopover((cur) => (cur === 'speed' ? null : 'speed'))}
              className={[
                'inline-flex h-6 min-w-[40px] cursor-pointer items-center justify-center rounded-md border px-1.5 font-mono text-[11px] font-medium transition-colors',
                isNonDefaultSpeed || openPopover === 'speed'
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-border-primary bg-bg-tertiary text-text-primary hover:border-accent/60',
              ].join(' ')}
            >
              {speedLabel}
            </button>

            {openPopover === 'speed' && (
              <div
                id="speed-popover"
                role="listbox"
                aria-label="Playback speed"
                className="absolute bottom-full right-0 z-40 mb-2 flex w-[76px] flex-col gap-0.5 rounded-xl border border-border-primary bg-bg-secondary p-1 shadow-2xl"
              >
                {SPEED_OPTIONS.map((rate) => {
                  const selected = Math.abs(rate - serverSpeed) < 1e-3;
                  return (
                    <button
                      key={rate}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        runtime.clock.setSpeed(rate);
                        runtime.setSpeed(rate);
                        setOpenPopover(null);
                      }}
                      className={[
                        'cursor-pointer rounded-md px-2 py-1 text-center font-mono text-[11.5px] font-medium transition-colors',
                        selected
                          ? 'bg-accent/15 text-accent'
                          : 'text-text-primary hover:bg-bg-tertiary',
                      ].join(' ')}
                    >
                      {`${rate}x`}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            id="mute-btn"
            type="button"
            aria-label={isMutedOrZero ? 'Unmute' : 'Mute'}
            title={m.muteTitle}
            onClick={() => runtime.toggleMute()}
            className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-primary transition-colors hover:bg-bg-tertiary"
          >
            {isMutedOrZero ? (
              <VolumeX className="h-4 w-4 text-text-secondary" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <input
            ref={volumeSliderRef}
            id="volume-slider"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={serverMuted ? 0 : localVolume}
            aria-label="Volume"
            onChange={(e) => {
              const val = Math.min(1, Math.max(0, Number(e.target.value)));
              setLocalVolume(val);
              if (serverMuted && val > 0) {
                runtime.setMute(false);
              }
              runtime.setVolume(val);
            }}
            className="h-1 w-[76px] cursor-pointer accent-accent"
          />
        </div>
      </div>
    </footer>
  );
}
