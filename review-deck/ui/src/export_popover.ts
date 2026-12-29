import { getLocale, msg } from './i18n';
import { getPresetDisplayName, type PresetId } from './i18n/preset_labels';
import type { ExportCapabilitiesMessage, ExportStatusMessage } from './protocol';

export interface ExportStartPayload {
  preset: string;
  output_path?: string;
  resolution?: string;
  fps?: number;
  codec?: string;
  quality?: string;
  format?: string;
  subtitle_mode?: string;
  subtitle_sidecar?: string;
}

export interface ExportPopoverDeps {
  btnEl: HTMLButtonElement;
  popoverEl: HTMLElement;
  onBeforeOpen?: () => void;
  onBrowseSavePath: (opts: { default_path?: string; format?: string }) => void;
  onStartExport: (payload: ExportStartPayload) => void;
  onCancelExport: () => void;
}

interface PresetOption {
  id: PresetId;
  spec: (srcFps: string, nativeSize: string) => string;
  ext: string;
  defaultCodec: string; // '' for audio-only
  audioOnly?: boolean;
}

const PRESETS: readonly PresetOption[] = [
  { id: 'youtube_1080p_sdr', spec: (f) => `H.264 · 1080p · ${f}`, ext: 'mp4', defaultCodec: 'h264' },
  { id: 'bilibili_1080p60', spec: () => 'H.264 · 1080p · 60fps', ext: 'mp4', defaultCodec: 'h264' },
  { id: 'tiktok_1080p_vertical', spec: () => 'H.264 · 9:16 · 30fps', ext: 'mp4', defaultCodec: 'h264' },
  { id: 'youtube_4k_sdr', spec: (f) => `H.264 · 2160p · ${f}`, ext: 'mp4', defaultCodec: 'h264' },
  { id: 'web_compat_h264', spec: (f, n) => `H.264 · ${n} · ${f}`, ext: 'mp4', defaultCodec: 'h264' },
  { id: 'master_prores_422_hq', spec: (f) => `ProRes · MOV · ${f}`, ext: 'mov', defaultCodec: 'prores' },
  { id: 'audio_podcast_m4a', spec: () => 'AAC 192k · 48kHz · M4A', ext: 'm4a', defaultCodec: '', audioOnly: true },
  { id: 'audio_master_wav', spec: () => 'PCM f32 · 48kHz · WAV', ext: 'wav', defaultCodec: '', audioOnly: true },
];

const CODEC_OPTIONS: readonly {
  id: string;
  base: string;
  alphaKey: 'codecNoAlpha' | 'codecAlphaMacOnly' | 'codecAlphaWebm' | 'codecAlphaProres';
}[] = [
  { id: 'h264', base: 'H.264', alphaKey: 'codecNoAlpha' },
  { id: 'hevc', base: 'HEVC / H.265', alphaKey: 'codecAlphaMacOnly' },
  { id: 'av1', base: 'AV1', alphaKey: 'codecNoAlpha' },
  { id: 'vp9', base: 'VP9', alphaKey: 'codecAlphaWebm' },
  { id: 'prores', base: 'ProRes', alphaKey: 'codecAlphaProres' },
];

const FORMAT_OPTIONS: readonly { id: string; label: string; audioOnly?: boolean }[] = [
  { id: 'mp4', label: 'MP4' },
  { id: 'mov', label: 'MOV' },
  { id: 'mkv', label: 'MKV' },
  { id: 'webm', label: 'WebM' },
  { id: 'm4a', label: 'M4A (Audio)', audioOnly: true },
  { id: 'wav', label: 'WAV (Audio)', audioOnly: true },
];

// Non-orthogonal codec <-> container compatibility matrix (first item is default container).
const CODEC_CONTAINERS: Record<string, readonly string[]> = {
  h264: ['mp4', 'mov', 'mkv'],
  hevc: ['mp4', 'mov', 'mkv'],
  av1: ['mp4', 'mkv', 'webm'],
  vp9: ['webm', 'mkv'],
  prores: ['mov'],
};

const CONTAINER_DEFAULT_CODEC: Record<string, string> = {
  mp4: 'h264',
  mov: 'prores',
  mkv: 'h264',
  webm: 'vp9',
};

function replaceExtension(filePath: string, newExt: string): string {
  const trimmed = filePath.trim();
  if (!trimmed || !newExt) return trimmed;
  if (/\.[a-z0-9]{2,5}$/i.test(trimmed)) {
    return trimmed.replace(/\.[a-z0-9]{2,5}$/i, `.${newExt}`);
  }
  return trimmed;
}

export class ExportPopoverController {
  private readonly deps: ExportPopoverDeps;
  private open = false;
  private loaded = false;
  private showMore = false;
  private browsing = false;
  private selectedPreset = 'youtube_1080p_sdr';
  private outputPath = '';
  private resolution = '';
  private fps = '';
  private codec = '';
  private quality = '';
  private format = '';
  private subtitleMode = '';
  private subtitleSidecar = '';
  private status: ExportStatusMessage = { type: 'export_status', state: 'idle', progress: 0 };
  private capabilities: ExportCapabilitiesMessage | null = null;
  private completedClock = '';

  constructor(deps: ExportPopoverDeps) {
    this.deps = deps;
    this.bindEvents();
    this.renderButton();
  }

  public setLoaded(loaded: boolean): void {
    this.loaded = loaded;
    if (!loaded) {
      this.close();
    }
    this.renderButton();
  }

  public applyExportStatus(next: ExportStatusMessage): void {
    const prevState = this.status.state;
    this.status = next;
    if (next.state === 'running') {
      this.completedClock = '';
    } else if (next.state === 'completed' && prevState !== 'completed') {
      const now = new Date();
      this.completedClock = [now.getHours(), now.getMinutes(), now.getSeconds()]
        .map((n) => String(n).padStart(2, '0'))
        .join(':');
    }
    this.renderButton();
    if (this.open) {
      this.renderPopover();
    }
  }

  public applyBrowseSavePathResult(path: string, cancelled: boolean): void {
    this.browsing = false;
    if (!cancelled && path) {
      this.outputPath = path;
    }
    if (this.open) {
      this.renderPopover();
    }
  }

  public applyCapabilities(caps: ExportCapabilitiesMessage): void {
    this.capabilities = caps;
    if (this.open) {
      this.renderPopover();
    }
  }

  public refreshLocale(): void {
    this.renderButton();
    if (this.open) {
      this.renderPopover();
    }
  }

  public get isOpen(): boolean {
    return this.open;
  }

  public close(): void {
    if (!this.open) return;
    this.open = false;
    this.deps.popoverEl.hidden = true;
    this.deps.btnEl.setAttribute('aria-expanded', 'false');
  }

  private currentPreset(): PresetOption {
    return PRESETS.find((p) => p.id === this.selectedPreset) ?? PRESETS[0];
  }

  private effectiveCodec(): string {
    if (this.format === 'm4a' || this.format === 'wav') return '';
    return this.codec || this.currentPreset().defaultCodec;
  }

  private effectiveFormat(): string {
    return this.format || this.currentPreset().ext;
  }

  private isFormatCompatible(fmt: string): boolean {
    const effCodec = this.effectiveCodec();
    if (!effCodec) {
      // Audio-only preset: only audio containers make sense unless user picks a video codec.
      return fmt === 'm4a' || fmt === 'wav';
    }
    if (fmt === 'm4a' || fmt === 'wav') return true; // switching to audio-only is always allowed
    const allowed = CODEC_CONTAINERS[effCodec];
    return !allowed || allowed.includes(fmt);
  }

  private bindEvents(): void {
    this.deps.btnEl.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (!this.loaded) return;
      if (this.open) {
        this.close();
      } else {
        this.deps.onBeforeOpen?.();
        this.open = true;
        this.deps.btnEl.setAttribute('aria-expanded', 'true');
        this.renderPopover();
        this.deps.popoverEl.hidden = false;
      }
    });

    document.addEventListener('pointerdown', (ev) => {
      if (!this.open) return;
      const target = ev.target as Node | null;
      if (target && (this.deps.popoverEl.contains(target) || this.deps.btnEl.contains(target))) {
        return;
      }
      this.close();
    });

    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && this.open) {
        this.close();
      }
    });
  }

  private renderButton(): void {
    const m = msg();
    const isRunning = this.status.state === 'running';
    this.deps.btnEl.disabled = !this.loaded;
    this.deps.btnEl.classList.toggle('is-running', isRunning);
    const exportIcon =
      '<svg class="btn-icon" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M8 10.5V2.5"/>' +
      '<path d="M4.75 5.5L8 2.25L11.25 5.5"/>' +
      '<path d="M2.5 10.5v2.25A1.25 1.25 0 0 0 3.75 14h8.5a1.25 1.25 0 0 0 1.25-1.25V10.5"/>' +
      '</svg>';
    const label = isRunning
      ? m.exportBtnProgress(Math.min(100, Math.max(0, Math.round((this.status.progress || 0) * 100))))
      : m.exportBtn;
    this.deps.btnEl.innerHTML = `${exportIcon}<span>${escapeHtml(label)}</span>`;
  }

  private handleBrowsePath(): void {
    if (this.browsing) return;
    this.browsing = true;
    this.renderPopover();
    this.deps.onBrowseSavePath({
      default_path: this.outputPath.trim() || undefined,
      format: this.effectiveFormat(),
    });
  }

  private renderStatusBlock(): string {
    const m = msg();
    const st = this.status;
    if (st.state === 'idle') return '';
    const pct = Math.min(100, Math.max(0, Math.round((st.progress || 0) * 100)));
    let label = '';
    if (st.state === 'running') {
      label = m.exportRunning(pct);
    } else if (st.state === 'completed') {
      const elapsed = formatElapsedMs(st.elapsed_ms);
      label =
        this.completedClock && elapsed
          ? `✓ ${m.exportDoneDetail(this.completedClock, elapsed)}`
          : `✓ ${m.exportDone}`;
    } else if (st.state === 'cancelled') {
      label = m.exportCancelled;
    } else if (st.state === 'failed') {
      label = m.exportFailed(st.error || 'Unknown error');
    }

    const pathLine =
      st.output_path && (st.state === 'running' || st.state === 'completed')
        ? `<div class="export-output-path">${escapeHtml(st.output_path)}</div>`
        : '';

    return `
      <div class="export-progress-box">
        <div>${escapeHtml(label)}</div>
        ${
          st.state === 'running'
            ? `<div class="export-progress-bar"><div class="export-progress-fill" style="width:${pct}%"></div></div>`
            : ''
        }
        ${pathLine}
      </div>
    `;
  }

  private renderPopover(): void {
    const m = msg();
    const loc = getLocale();
    const isRunning = this.status.state === 'running';
    const isAudioOnly = !this.effectiveCodec();

    const presetCards = PRESETS.map((p) => {
      const cap = this.capabilities?.presets?.[p.id];
      const unsupported = cap ? !cap.supported : false;
      const active = this.selectedPreset === p.id && !unsupported ? ' is-active' : '';
      const cls = `export-preset-card${active}${unsupported ? ' is-unsupported' : ''}`;
      const name = getPresetDisplayName(loc, p.id);
      const spec = p.spec(m.srcFps, m.nativeSize);
      const titleAttr = unsupported && cap?.reason ? ` title="${escapeAttr(cap.reason)}"` : '';
      const specText = unsupported ? m.exportUnsupportedTag : spec;
      return `
        <button type="button" class="${cls}" data-preset="${p.id}"${titleAttr} ${isRunning || unsupported ? 'disabled' : ''}>
          <span class="export-preset-name">${name}</span>
          <span class="export-preset-spec">${escapeHtml(specText)}</span>
        </button>
      `;
    }).join('');

    const opt = (val: string, cur: string, label: string, disabled = false) =>
      `<option value="${val}"${cur === val ? ' selected' : ''}${disabled ? ' disabled' : ''}>${escapeHtml(label)}</option>`;

    const codecOpts = CODEC_OPTIONS.map((c) => {
      const cap = this.capabilities?.codecs?.[c.id];
      const unsupported = cap ? !cap.supported : false;
      const baseLabel = `${c.base} (${m[c.alphaKey]})`;
      const label = unsupported ? `${baseLabel} [${m.exportUnsupportedTag}]` : baseLabel;
      return opt(c.id, this.codec, label, unsupported);
    }).join('');

    const formatOpts = FORMAT_OPTIONS.map((f) => {
      const compat = this.isFormatCompatible(f.id);
      const label = compat ? f.label : `${f.label} (${m.exportIncompatibleTag})`;
      return opt(f.id, this.format, label, !compat);
    }).join('');

    this.deps.popoverEl.innerHTML = `
      <div class="pop-header">
        <div class="pop-header-row">
          <span class="pop-title">${m.exportTitle}</span>
          <button type="button" class="sticky-close-btn" data-action="close" aria-label="${m.close}">×</button>
        </div>
      </div>
      <div class="pop-section">
        <span class="pop-label">${m.exportPresetsLabel}</span>
        <div class="export-preset-grid">${presetCards}</div>
      </div>
      <div class="export-field">
        <label class="pop-label">${m.exportOutputPathLabel}</label>
        <div class="export-path-row">
          <input type="text" class="export-input" data-field="output_path" value="${escapeAttr(this.outputPath)}" placeholder="${escapeAttr(m.exportOutputPathPlaceholder)}" ${isRunning ? 'disabled' : ''} />
          <button type="button" class="export-browse-btn" data-action="browse" ${isRunning || this.browsing ? 'disabled' : ''}>${m.exportBrowseBtn}</button>
        </div>
      </div>
      <button type="button" class="export-more-btn" data-action="toggle-more" ${isRunning ? 'disabled' : ''}>
        <span>${this.showMore ? '▾' : '▸'}</span>
        <span>${m.exportMoreToggle}</span>
      </button>
      <div class="export-advanced" ${this.showMore ? '' : 'hidden'}>
        <div class="export-grid">
          <div class="export-field">
            <label class="pop-label">${m.exportResLabel}</label>
            <select class="export-select" data-field="resolution" ${isRunning || isAudioOnly ? 'disabled' : ''}>
              ${opt('', this.resolution, m.exportFollowPreset)}
              ${opt('match_canvas', this.resolution, m.exportResMatch)}
              ${opt('2160p', this.resolution, '2160p (4K)')}
              ${opt('1440p', this.resolution, '1440p (2K)')}
              ${opt('1080p', this.resolution, '1080p')}
              ${opt('720p', this.resolution, '720p')}
              ${opt('480p', this.resolution, '480p')}
            </select>
          </div>
          <div class="export-field">
            <label class="pop-label">${m.exportFpsLabel}</label>
            <select class="export-select" data-field="fps" ${isRunning || isAudioOnly ? 'disabled' : ''}>
              ${opt('', this.fps, m.exportFollowPreset)}
              ${opt('24', this.fps, '24 fps')}
              ${opt('25', this.fps, '25 fps')}
              ${opt('30', this.fps, '30 fps')}
              ${opt('50', this.fps, '50 fps')}
              ${opt('60', this.fps, '60 fps')}
            </select>
          </div>
          <div class="export-field">
            <label class="pop-label">${m.exportCodecLabel}</label>
            <select class="export-select" data-field="codec" ${isRunning ? 'disabled' : ''}>
              ${opt('', this.codec, m.exportFollowPreset)}
              ${codecOpts}
            </select>
          </div>
          <div class="export-field">
            <label class="pop-label">${m.exportFormatLabel}</label>
            <select class="export-select" data-field="format" ${isRunning ? 'disabled' : ''}>
              ${opt('', this.format, m.exportFollowPreset)}
              ${formatOpts}
            </select>
          </div>
          <div class="export-field">
            <label class="pop-label">${m.exportQualityLabel}</label>
            <select class="export-select" data-field="quality" ${isRunning || isAudioOnly ? 'disabled' : ''}>
              ${opt('', this.quality, m.exportFollowPreset)}
              ${opt('low', this.quality, m.exportQualityLow)}
              ${opt('standard', this.quality, m.exportQualityStandard)}
              ${opt('high', this.quality, m.exportQualityHigh)}
              ${opt('ultra', this.quality, m.exportQualityUltra)}
            </select>
          </div>
          <div class="export-field">
            <label class="pop-label">${m.exportSubLabel}</label>
            <select class="export-select" data-field="subtitle_mode" ${isRunning || isAudioOnly ? 'disabled' : ''}>
              ${opt('', this.subtitleMode, m.exportFollowPreset)}
              ${opt('burn_in', this.subtitleMode, m.exportSubBurnIn)}
              ${opt('soft_mux', this.subtitleMode, m.exportSubSoft)}
              ${opt('none', this.subtitleMode, m.exportSubNone)}
            </select>
          </div>
          <div class="export-field">
            <label class="pop-label">${m.exportSidecarLabel}</label>
            <select class="export-select" data-field="subtitle_sidecar" ${isRunning ? 'disabled' : ''}>
              ${opt('', this.subtitleSidecar, m.exportFollowPreset)}
              ${opt('none', this.subtitleSidecar, m.exportSidecarNone)}
              ${opt('srt', this.subtitleSidecar, 'SRT (.srt)')}
              ${opt('ass', this.subtitleSidecar, 'ASS (.ass)')}
              ${opt('vtt', this.subtitleSidecar, 'WebVTT (.vtt)')}
            </select>
          </div>
        </div>
      </div>
      ${this.renderStatusBlock()}
      <div class="export-actions">
        ${
          isRunning
            ? `<button type="button" class="sticky-btn sticky-btn-danger" data-action="cancel">${m.exportCancelBtn}</button>`
            : `<button type="button" class="export-primary-btn" data-action="start">${m.exportStartBtn}</button>`
        }
      </div>
    `;

    this.deps.popoverEl.querySelector('[data-action="close"]')?.addEventListener('click', () => {
      this.close();
    });

    this.deps.popoverEl.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        this.selectedPreset = btn.dataset.preset || 'youtube_1080p_sdr';
        // Reset codec & container overrides so the newly chosen preset's coherent pair applies.
        this.codec = '';
        this.format = '';
        if (this.outputPath) {
          this.outputPath = replaceExtension(this.outputPath, this.effectiveFormat());
        }
        this.renderPopover();
      });
    });

    this.deps.popoverEl
      .querySelector('[data-action="toggle-more"]')
      ?.addEventListener('click', () => {
        this.showMore = !this.showMore;
        this.renderPopover();
      });

    this.deps.popoverEl.querySelector('[data-action="browse"]')?.addEventListener('click', () => {
      this.handleBrowsePath();
    });

    this.deps.popoverEl
      .querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-field]')
      .forEach((el) => {
        el.addEventListener('input', () => this.syncField(el, false));
        el.addEventListener('change', () => this.syncField(el, true));
      });

    this.deps.popoverEl.querySelector('[data-action="start"]')?.addEventListener('click', () => {
      const payload: ExportStartPayload = { preset: this.selectedPreset };
      if (this.outputPath.trim()) payload.output_path = this.outputPath.trim();
      if (this.resolution) payload.resolution = this.resolution;
      if (this.fps) payload.fps = Number(this.fps);
      if (this.codec) payload.codec = this.codec;
      if (this.quality) payload.quality = this.quality;
      if (this.format) payload.format = this.format;
      if (this.subtitleMode) payload.subtitle_mode = this.subtitleMode;
      if (this.subtitleSidecar) payload.subtitle_sidecar = this.subtitleSidecar;
      this.deps.onStartExport(payload);
    });

    this.deps.popoverEl.querySelector('[data-action="cancel"]')?.addEventListener('click', () => {
      this.deps.onCancelExport();
    });
  }

  private syncField(el: HTMLInputElement | HTMLSelectElement, isChange: boolean): void {
    const f = el.dataset.field;
    if (f === 'output_path') {
      this.outputPath = el.value;
      return;
    }
    if (f === 'resolution') this.resolution = el.value;
    else if (f === 'fps') this.fps = el.value;
    else if (f === 'quality') this.quality = el.value;
    else if (f === 'subtitle_mode') this.subtitleMode = el.value;
    else if (f === 'subtitle_sidecar') this.subtitleSidecar = el.value;
    else if (f === 'codec') {
      this.codec = el.value;
      if (isChange) {
        const effCodec = this.effectiveCodec();
        const allowed = effCodec ? CODEC_CONTAINERS[effCodec] : undefined;
        const effFmt = this.effectiveFormat();
        if (allowed && !allowed.includes(effFmt)) {
          // Auto-reconcile container to the default compatible container for this codec.
          this.format = allowed[0] === this.currentPreset().ext ? '' : allowed[0];
        }
        if (this.outputPath) {
          this.outputPath = replaceExtension(this.outputPath, this.effectiveFormat());
        }
        this.renderPopover();
      }
    } else if (f === 'format') {
      this.format = el.value;
      if (isChange) {
        const effFmt = this.effectiveFormat();
        if (effFmt === 'm4a' || effFmt === 'wav') {
          this.codec = '';
        } else {
          const effCodec = this.effectiveCodec();
          const allowed = effCodec ? CODEC_CONTAINERS[effCodec] : undefined;
          if (!effCodec || (allowed && !allowed.includes(effFmt))) {
            const fallback = CONTAINER_DEFAULT_CODEC[effFmt] ?? 'h264';
            this.codec = fallback === this.currentPreset().defaultCodec ? '' : fallback;
          }
        }
        if (this.outputPath) {
          this.outputPath = replaceExtension(this.outputPath, effFmt);
        }
        this.renderPopover();
      }
    }
  }
}

function formatElapsedMs(ms?: number): string {
  if (typeof ms !== 'number' || ms <= 0) return '';
  if (ms < 1000) return `${ms}ms`;
  const sec = ms / 1000;
  if (sec < 60) return `${sec.toFixed(1)}s`;
  const mins = Math.floor(sec / 60);
  const rem = Math.round(sec % 60);
  return `${mins}m ${rem}s`;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttr(s: string): string {
  return escapeHtml(s).replace(/"/g, '&quot;');
}
