import { getLocale, msg } from './i18n';
import { getCanvasOverlayToolsCopy } from './i18n/canvas_tools_i18n';
import type { PlaybackState, PreviewStateMessage } from './protocol';
import type { TimelinePlayheadClock } from './timeline_clock';
import type { ConnectionStatus } from './ws_client';

export interface ControlActions {
  clock: TimelinePlayheadClock;
  onTogglePlay: () => void;
  onScrubBegin: () => void;
  onScrubTo: (ptsNs: number) => void;
  onScrubEnd: (ptsNs: number) => void;
  onSetVolume: (volume: number) => void;
  onSetMute: (muted: boolean) => void;
  onSetSpeed: (speed: number) => void;
  onLoadPath: (draftPath: string) => void;
}

export function formatTimecode(ns: number): string {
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

function basename(filePath: string): string {
  if (!filePath) return '';
  const parts = filePath.split(/[/\\]/);
  return parts[parts.length - 1] || filePath;
}

export class PreviewControls {
  private readonly actions: ControlActions;

  private readonly draftBadge: HTMLButtonElement;
  private lastDraftPath = '';
  private readonly connStatus: HTMLElement;
  private readonly connLabel: HTMLElement;
  private readonly errorBanner: HTMLElement;
  private readonly errorText: HTMLElement;
  private readonly errorDismiss: HTMLButtonElement;
  private readonly reloadErrorBanner: HTMLElement;
  private readonly reloadErrorBadge: HTMLElement;
  private readonly reloadErrorText: HTMLElement;
  private readonly reloadErrorDismiss: HTMLButtonElement;
  private readonly emptyState: HTMLElement;
  private readonly emptyLoadForm: HTMLFormElement;
  private readonly emptyPathInput: HTMLInputElement;
  private readonly scrubber: HTMLElement;
  private readonly scrubberFill: HTMLElement;
  private readonly scrubberThumb: HTMLElement;
  private readonly playBtn: HTMLButtonElement;
  private readonly iconPlay: SVGElement;
  private readonly iconPause: SVGElement;
  private readonly timecodeEl: HTMLElement;
  private readonly muteBtn: HTMLButtonElement;
  private readonly iconVolOn: SVGElement;
  private readonly iconVolOff: SVGElement;
  private readonly volumeSlider: HTMLInputElement;
  private readonly speedBtn: HTMLButtonElement;
  private readonly speedPopover: HTMLElement;

  private loaded = false;
  private lastConnStatus: ConnectionStatus = 'connecting';
  private lastConnDetail?: string;
  private playbackState: PlaybackState = 'stopped';
  private durationNs = 0;
  private muted = false;
  private volume = 1;
  private speed = 1;
  private static readonly SPEED_OPTIONS: readonly number[] = [4, 3, 2, 1.5, 1.25, 1, 0.75, 0.5];

  private isScrubbing = false;
  private scrubPointerId: number | null = null;
  private lastScrubSentAt = 0;
  private pendingScrubPtsNs: number | null = null;
  private scrubThrottleTimer: number | null = null;

  constructor(actions: ControlActions) {
    this.actions = actions;

    this.draftBadge = this.mustEl('draft-badge') as HTMLButtonElement;
    this.connStatus = this.mustEl('conn-status');
    this.connLabel = this.mustEl('conn-label');
    this.errorBanner = this.mustEl('error-banner');
    this.errorText = this.mustEl('error-text');
    this.errorDismiss = this.mustEl('error-dismiss') as HTMLButtonElement;
    this.reloadErrorBanner = this.mustEl('reload-error-banner');
    this.reloadErrorBadge = this.mustEl('reload-error-badge');
    this.reloadErrorText = this.mustEl('reload-error-text');
    this.reloadErrorDismiss = this.mustEl('reload-error-dismiss') as HTMLButtonElement;
    this.emptyState = this.mustEl('empty-state');
    this.emptyLoadForm = this.mustEl('empty-load-form') as HTMLFormElement;
    this.emptyPathInput = this.mustEl('empty-path-input') as HTMLInputElement;
    this.scrubber = this.mustEl('scrubber');
    this.scrubberFill = this.mustEl('scrubber-fill');
    this.scrubberThumb = this.mustEl('scrubber-thumb');
    this.playBtn = this.mustEl('play-btn') as HTMLButtonElement;
    this.iconPlay = this.mustEl('icon-play') as unknown as SVGElement;
    this.iconPause = this.mustEl('icon-pause') as unknown as SVGElement;
    this.timecodeEl = this.mustEl('timecode');
    this.muteBtn = this.mustEl('mute-btn') as HTMLButtonElement;
    this.iconVolOn = this.mustEl('icon-vol-on') as unknown as SVGElement;
    this.iconVolOff = this.mustEl('icon-vol-off') as unknown as SVGElement;
    this.volumeSlider = this.mustEl('volume-slider') as HTMLInputElement;
    this.speedBtn = this.mustEl('speed-btn') as HTMLButtonElement;
    this.speedPopover = this.mustEl('speed-popover');

    this.buildSpeedPopover();
    this.bindEvents();
    this.actions.clock.onPtsChange((ptsNs) => this.renderTimeline(ptsNs));
    this.updateEnabledState();
    this.renderSpeed();
  }

  private mustEl(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing DOM element #${id}`);
    return el;
  }

  private bindEvents(): void {
    this.playBtn.addEventListener('click', () => {
      if (!this.loaded) return;
      this.actions.onTogglePlay();
    });

    this.muteBtn.addEventListener('click', () => {
      if (!this.loaded) return;
      this.muted = !this.muted;
      this.renderVolume();
      this.actions.onSetMute(this.muted);
    });

    this.speedBtn.addEventListener('click', (ev: MouseEvent) => {
      ev.stopPropagation();
      if (!this.loaded) return;
      const opening = this.speedPopover.hidden;
      this.setSpeedPopoverOpen(opening);
    });

    document.addEventListener('click', (ev: MouseEvent) => {
      if (this.speedPopover.hidden) return;
      const target = ev.target as Node | null;
      if (target && (this.speedPopover.contains(target) || this.speedBtn.contains(target))) return;
      this.setSpeedPopoverOpen(false);
    });

    window.addEventListener('keydown', (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && !this.speedPopover.hidden) {
        this.setSpeedPopoverOpen(false);
      }
    });

    this.volumeSlider.addEventListener('input', () => {
      if (!this.loaded) return;
      const val = Math.min(1, Math.max(0, Number(this.volumeSlider.value)));
      this.volume = val;
      if (this.muted && val > 0) {
        this.muted = false;
        this.actions.onSetMute(false);
      }
      this.renderVolume();
      this.actions.onSetVolume(val);
    });

    this.errorDismiss.addEventListener('click', () => {
      this.setError(null);
    });

    this.reloadErrorDismiss.addEventListener('click', () => {
      this.setReloadError(null);
    });

    this.emptyLoadForm.addEventListener('submit', (ev: SubmitEvent) => {
      ev.preventDefault();
      const raw = this.emptyPathInput.value.trim().replace(/^["']|["']$/g, '');
      if (!raw) return;
      this.setError(null);
      this.actions.onLoadPath(raw);
    });

    // Pointer-based scrubbing: pointerdown -> scrub_begin, throttled pointermove -> scrub_to, pointerup -> scrub_end.
    this.scrubber.addEventListener('pointerdown', (ev: PointerEvent) => {
      if (!this.loaded || this.durationNs <= 0 || ev.button !== 0) return;
      ev.preventDefault();
      this.isScrubbing = true;
      this.scrubPointerId = ev.pointerId;
      this.scrubber.setAttribute('data-scrubbing', 'true');
      try {
        this.scrubber.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore if capture is unsupported.
      }
      this.actions.onScrubBegin();
      const ptsNs = this.pointerToPtsNs(ev.clientX);
      this.actions.clock.beginScrub(ptsNs);
      this.sendThrottledScrubTo(ptsNs, true);
    });

    this.scrubber.addEventListener('pointermove', (ev: PointerEvent) => {
      if (!this.isScrubbing || ev.pointerId !== this.scrubPointerId) return;
      const ptsNs = this.pointerToPtsNs(ev.clientX);
      this.actions.clock.updateScrub(ptsNs);
      this.sendThrottledScrubTo(ptsNs, false);
    });

    const finishScrub = (ev: PointerEvent) => {
      if (!this.isScrubbing || ev.pointerId !== this.scrubPointerId) return;
      this.isScrubbing = false;
      this.scrubPointerId = null;
      this.scrubber.removeAttribute('data-scrubbing');
      try {
        if (this.scrubber.hasPointerCapture(ev.pointerId)) {
          this.scrubber.releasePointerCapture(ev.pointerId);
        }
      } catch {
        // Ignore.
      }
      this.clearScrubThrottle();
      const ptsNs = this.pointerToPtsNs(ev.clientX);
      this.actions.clock.endScrub(ptsNs, true, 1000);
      this.actions.onScrubEnd(ptsNs);
    };

    this.scrubber.addEventListener('pointerup', finishScrub);
    this.scrubber.addEventListener('pointercancel', finishScrub);

    // Keyboard shortcuts: Space for Play/Pause, M for Mute.
    window.addEventListener('keydown', (ev: KeyboardEvent) => {
      if (!this.loaded) return;
      const target = ev.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        if (target === this.volumeSlider && ev.code === 'Space') {
          ev.preventDefault();
          this.actions.onTogglePlay();
        }
        return;
      }

      if (ev.code === 'Space') {
        ev.preventDefault();
        this.actions.onTogglePlay();
      } else if (ev.key === 'm' || ev.key === 'M') {
        ev.preventDefault();
        this.muted = !this.muted;
        this.renderVolume();
        this.actions.onSetMute(this.muted);
      }
    });
  }

  private pointerToPtsNs(clientX: number): number {
    const rect = this.scrubber.getBoundingClientRect();
    if (rect.width <= 0 || this.durationNs <= 0) return 0;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    return Math.round(ratio * this.durationNs);
  }

  private sendThrottledScrubTo(ptsNs: number, immediate: boolean): void {
    const now = performance.now();
    const minIntervalMs = 33; // ~30Hz
    if (immediate || now - this.lastScrubSentAt >= minIntervalMs) {
      this.clearScrubThrottle();
      this.lastScrubSentAt = now;
      this.actions.onScrubTo(ptsNs);
      return;
    }

    this.pendingScrubPtsNs = ptsNs;
    if (this.scrubThrottleTimer === null) {
      const wait = Math.max(1, minIntervalMs - (now - this.lastScrubSentAt));
      this.scrubThrottleTimer = window.setTimeout(() => {
        this.scrubThrottleTimer = null;
        if (this.isScrubbing && this.pendingScrubPtsNs !== null) {
          const next = this.pendingScrubPtsNs;
          this.pendingScrubPtsNs = null;
          this.lastScrubSentAt = performance.now();
          this.actions.onScrubTo(next);
        }
      }, wait);
    }
  }

  private clearScrubThrottle(): void {
    this.pendingScrubPtsNs = null;
    if (this.scrubThrottleTimer !== null) {
      window.clearTimeout(this.scrubThrottleTimer);
      this.scrubThrottleTimer = null;
    }
  }

  public get isPlaying(): boolean {
    return this.playbackState === 'playing';
  }

  public applyState(state: PreviewStateMessage): void {
    const prevLoaded = this.loaded;
    const prevDraftPath = this.lastDraftPath;
    this.durationNs = Math.max(0, state.duration_ns || 0);
    this.loaded = state.loaded && this.durationNs > 0;
    this.playbackState = state.state;
    this.volume =
      typeof state.volume === 'number' ? Math.min(1, Math.max(0, state.volume)) : this.volume;
    this.muted = Boolean(state.muted);
    if (typeof state.speed === 'number' && Number.isFinite(state.speed) && state.speed > 0) {
      this.speed = Math.min(4, Math.max(0.25, state.speed));
    }

    const nextDraftPath = this.loaded && state.draft_path ? state.draft_path : '';
    this.lastDraftPath = nextDraftPath;
    if (this.loaded !== prevLoaded || nextDraftPath !== prevDraftPath) {
      this.renderDraftBadge();
    }

    this.emptyState.hidden = this.loaded;
    const displayError =
      state.error && state.error !== 'No draft loaded' && this.loaded ? state.error : null;
    this.setError(displayError);

    this.updateEnabledState();
    this.renderPlayButton();
    this.renderTimeline(this.actions.clock.currentPtsNs);
    this.renderVolume();
    this.renderSpeed();
  }

  public applyFrameState(state: PlaybackState): void {
    this.playbackState = state;
    this.renderPlayButton();
  }

  public setConnectionStatus(status: ConnectionStatus, detail?: string): void {
    this.lastConnStatus = status;
    this.lastConnDetail = detail;
    this.connStatus.setAttribute('data-state', status);
    const m = msg();
    if (status === 'connected') {
      this.connLabel.textContent = m.connLive;
      this.connStatus.title = m.connLiveTitle;
    } else if (status === 'connecting') {
      this.connLabel.textContent = m.connConnecting;
      this.connStatus.title = detail || m.connConnectingTitle;
    } else {
      this.connLabel.textContent = m.connOffline;
      this.connStatus.title = detail || m.connOfflineTitle;
    }
  }

  public refreshLocale(): void {
    const m = msg();
    this.renderDraftBadge();
    this.playBtn.title = m.playTitle;
    this.muteBtn.title = m.muteTitle;
    this.errorDismiss.title = m.close;
    this.errorDismiss.setAttribute('aria-label', m.close);
    const overlayCopy = getCanvasOverlayToolsCopy(getLocale());
    this.reloadErrorBadge.textContent = overlayCopy.reloadErrorBadge;
    this.reloadErrorDismiss.title = overlayCopy.reloadErrorDismiss;
    this.reloadErrorDismiss.setAttribute('aria-label', overlayCopy.reloadErrorDismiss);
    this.setConnectionStatus(this.lastConnStatus, this.lastConnDetail);
  }

  private renderDraftBadge(): void {
    const m = msg();
    if (this.loaded && this.lastDraftPath) {
      this.draftBadge.disabled = false;
      this.draftBadge.classList.add('is-clickable');
      const icon =
        '<svg class="draft-badge-icon" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M5.5 3.25C4.2 3.25 3.75 4 3.75 5.25v1.3c0 .75-.45 1.25-1.25 1.45.8.2 1.25.7 1.25 1.45v1.3c0 1.25.45 2 1.75 2"/>' +
        '<path d="M10.5 3.25c1.3 0 1.75.75 1.75 2v1.3c0 .75.45 1.25 1.25 1.45-.8.2-1.25.7-1.25 1.45v1.3c0 1.25-.45 2-1.75 2"/>' +
        '</svg>';
      const nameSpan = document.createElement('span');
      nameSpan.textContent = basename(this.lastDraftPath);
      this.draftBadge.innerHTML = icon;
      this.draftBadge.appendChild(nameSpan);
      this.draftBadge.title = `${this.lastDraftPath} — ${m.draftBadgeClickHint}`;
    } else {
      this.draftBadge.disabled = true;
      this.draftBadge.classList.remove('is-clickable');
      this.draftBadge.textContent = m.noDraft;
      this.draftBadge.title = m.noDraftTitle;
    }
  }

  public get isLoaded(): boolean {
    return this.loaded;
  }

  public get currentTimeNs(): number {
    return this.actions.clock.currentPtsNs;
  }

  public get totalDurationNs(): number {
    return this.durationNs;
  }

  public setError(message: string | null): void {
    if (message) {
      this.errorText.textContent = message;
      this.errorText.title = message;
      this.errorBanner.hidden = false;
    } else {
      this.errorText.textContent = '';
      this.errorBanner.hidden = true;
    }
  }

  public setReloadError(message: string | null): void {
    if (message) {
      this.reloadErrorText.textContent = message;
      this.reloadErrorText.title = message;
      this.reloadErrorBanner.hidden = false;
    } else {
      this.reloadErrorText.textContent = '';
      this.reloadErrorBanner.hidden = true;
    }
  }

  private updateEnabledState(): void {
    const disabled = !this.loaded;
    this.playBtn.disabled = disabled;
    this.muteBtn.disabled = disabled;
    this.volumeSlider.disabled = disabled;
    this.speedBtn.disabled = disabled;
    if (disabled) {
      this.setSpeedPopoverOpen(false);
    }
    this.scrubber.setAttribute('data-disabled', disabled ? 'true' : 'false');
  }

  private buildSpeedPopover(): void {
    this.speedPopover.innerHTML = '';
    for (const rate of PreviewControls.SPEED_OPTIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'speed-option';
      btn.dataset.speed = String(rate);
      btn.setAttribute('role', 'option');
      btn.textContent = `${rate}x`;
      btn.addEventListener('click', (ev: MouseEvent) => {
        ev.stopPropagation();
        if (!this.loaded) return;
        this.speed = rate;
        this.actions.clock.setSpeed(rate);
        this.renderSpeed();
        this.setSpeedPopoverOpen(false);
        this.actions.onSetSpeed(rate);
      });
      this.speedPopover.appendChild(btn);
    }
  }

  private setSpeedPopoverOpen(open: boolean): void {
    this.speedPopover.hidden = !open;
    this.speedBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  private renderSpeed(): void {
    const label = `${Number(this.speed.toFixed(2))}x`;
    this.speedBtn.textContent = label;
    this.speedBtn.classList.toggle('is-active', Math.abs(this.speed - 1) > 1e-3);
    const items = this.speedPopover.querySelectorAll<HTMLButtonElement>('.speed-option');
    for (const item of items) {
      const val = Number(item.dataset.speed);
      const selected = Math.abs(val - this.speed) < 1e-3;
      item.classList.toggle('is-selected', selected);
      item.setAttribute('aria-selected', selected ? 'true' : 'false');
    }
  }

  private renderPlayButton(): void {
    const playing = this.playbackState === 'playing';
    this.iconPlay.setAttribute('hidden', '');
    this.iconPause.setAttribute('hidden', '');
    if (playing) {
      this.iconPause.removeAttribute('hidden');
      this.playBtn.setAttribute('aria-label', 'Pause');
    } else {
      this.iconPlay.removeAttribute('hidden');
      this.playBtn.setAttribute('aria-label', 'Play');
    }
  }

  private renderTimeline(ptsNs: number): void {
    const ratio = this.durationNs > 0 ? Math.min(1, Math.max(0, ptsNs / this.durationNs)) : 0;
    const pct = `${(ratio * 100).toFixed(3)}%`;
    this.scrubberFill.style.width = pct;
    this.scrubberThumb.style.left = pct;
    this.scrubber.setAttribute('aria-valuenow', String(Math.round(ratio * 1000)));
    this.timecodeEl.textContent = `${formatTimecode(ptsNs)} / ${formatTimecode(this.durationNs)}`;
  }

  private renderVolume(): void {
    const isOff = this.muted || this.volume <= 0;
    this.iconVolOn.setAttribute('hidden', '');
    this.iconVolOff.setAttribute('hidden', '');
    if (isOff) {
      this.iconVolOff.removeAttribute('hidden');
      this.muteBtn.setAttribute('aria-label', 'Unmute');
    } else {
      this.iconVolOn.removeAttribute('hidden');
      this.muteBtn.setAttribute('aria-label', 'Mute');
    }
    this.volumeSlider.value = String(this.muted ? 0 : this.volume);
  }
}
