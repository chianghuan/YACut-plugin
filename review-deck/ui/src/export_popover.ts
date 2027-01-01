import {
  CODEC_CONTAINERS,
  CODEC_OPTIONS,
  CONTAINER_DEFAULT_CODEC,
  copyTextToClipboard,
  type ExportStartPayload,
  escapeAttr,
  escapeHtml,
  FORMAT_OPTIONS,
  formatElapsedMs,
  PRESETS,
  type PresetOption,
  replaceExtension,
} from './export_catalog';
import { getLocale, msg } from './i18n';
import { getPresetDisplayName } from './i18n/preset_labels';
import type { ExportCapabilitiesMessage, ExportStatusMessage } from './protocol';

export type { ExportStartPayload } from './export_catalog';

export interface ExportPopoverDeps {
  btnEl: HTMLButtonElement;
  popoverEl: HTMLElement;
  onBeforeOpen?: () => void;
  onBrowseSavePath: (opts: { default_path?: string; format?: string }) => void;
  onStartExport: (payload: ExportStartPayload) => void;
  onCancelExport: () => void;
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
    if (loaded === this.loaded) return;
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
      ? m.exportBtnProgress(
          Math.min(100, Math.max(0, Math.round((this.status.progress || 0) * 100))),
        )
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

    const paths: string[] = [];
    if (st.output_path && (st.state === 'running' || st.state === 'completed')) {
      paths.push(st.output_path);
    }
    if (st.state === 'completed' && Array.isArray(st.sidecar_paths)) {
      for (const sp of st.sidecar_paths) {
        if (sp && !paths.includes(sp)) {
          paths.push(sp);
        }
      }
    }
    const pathBlock =
      paths.length > 0
        ? `<div class="export-path-list">${paths
            .map(
              (p) => `
          <div class="export-path-item">
            <span class="export-output-path" title="${escapeAttr(p)}">${escapeHtml(p)}</span>
            <button type="button" class="export-copy-btn" data-copy-path="${escapeAttr(p)}">${escapeHtml(m.exportCopyPath)}</button>
          </div>`,
            )
            .join('')}</div>`
        : '';

    return `
      <div class="export-progress-box">
        <div>${escapeHtml(label)}</div>
        ${
          st.state === 'running'
            ? `<div class="export-progress-bar"><div class="export-progress-fill" style="width:${pct}%"></div></div>`
            : ''
        }
        ${pathBlock}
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
      const spec = p.spec(m.srcFps, m.nativeSize, m.audioOnlyTag);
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
      const label = unsupported
        ? `${baseLabel} [${m.exportUnsupportedTag}]`
        : isAudioOnly
          ? `${baseLabel} (${m.exportIncompatibleTag})`
          : baseLabel;
      return opt(c.id, this.codec, label, unsupported || isAudioOnly);
    }).join('');

    const formatOpts = FORMAT_OPTIONS.map((f) => {
      const compat = this.isFormatCompatible(f.id);
      const label = compat ? f.label : `${f.label} (${m.exportIncompatibleTag})`;
      return opt(f.id, this.format, label, !compat);
    }).join('');

    const hasOverrides = Boolean(
      this.resolution ||
        this.fps ||
        this.codec ||
        this.quality ||
        this.format ||
        this.subtitleMode ||
        this.subtitleSidecar,
    );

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
      <div class="export-field">
        <label class="pop-label">${m.exportFpsLabel}</label>
        <select class="export-select" data-field="fps" ${isRunning || isAudioOnly ? 'disabled' : ''}>
          ${opt('', this.fps, m.exportFollowPreset)}
          ${opt('24', this.fps, '24 fps')}
          ${opt('25', this.fps, '25 fps')}
          ${opt('30', this.fps, '30 fps')}
          ${opt('50', this.fps, '50 fps')}
          ${opt('60', this.fps, '60 fps')}
          ${opt('120', this.fps, '120 fps')}
        </select>
      </div>
      <div class="export-more-row">
        <button type="button" class="export-more-btn" data-action="toggle-more" ${isRunning ? 'disabled' : ''}>
          <span>${this.showMore ? '▾' : '▸'}</span>
          <span>${m.exportMoreToggle}</span>
        </button>
        <button type="button" class="export-reset-btn" data-action="reset-overrides" ${isRunning || !hasOverrides ? 'disabled' : ''}>${escapeHtml(m.exportResetDefaults)}</button>
      </div>
      <div class="export-advanced" ${this.showMore ? '' : 'hidden'}>
        <div class="export-more-hint">${escapeHtml(m.exportMoreHint)}</div>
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
            <label class="pop-label">${m.exportCodecLabel}</label>
            <select class="export-select" data-field="codec" ${isRunning || isAudioOnly ? 'disabled' : ''}>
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

    this.deps.popoverEl
      .querySelector('[data-action="reset-overrides"]')
      ?.addEventListener('click', () => {
        this.resolution = '';
        this.fps = '';
        this.codec = '';
        this.quality = '';
        this.format = '';
        this.subtitleMode = '';
        this.subtitleSidecar = '';
        if (this.outputPath) {
          this.outputPath = replaceExtension(this.outputPath, this.effectiveFormat());
        }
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

    this.deps.popoverEl.querySelectorAll<HTMLButtonElement>('[data-copy-path]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const text = btn.dataset.copyPath || '';
        if (!text) return;
        void copyTextToClipboard(text).then((ok) => {
          if (!ok) return;
          btn.textContent = `✓ ${m.exportCopied}`;
          btn.classList.add('is-copied');
          window.setTimeout(() => {
            btn.textContent = m.exportCopyPath;
            btn.classList.remove('is-copied');
          }, 1500);
        });
      });
    });
  }

  private syncField(el: HTMLInputElement | HTMLSelectElement, isChange: boolean): void {
    const f = el.dataset.field;
    if (f === 'output_path') {
      this.outputPath = el.value;
      return;
    }
    if (f === 'resolution') {
      this.resolution = el.value;
      if (isChange) this.renderPopover();
    } else if (f === 'fps') {
      this.fps = el.value;
      if (isChange) this.renderPopover();
    } else if (f === 'quality') {
      this.quality = el.value;
      if (isChange) this.renderPopover();
    } else if (f === 'subtitle_mode') {
      this.subtitleMode = el.value;
      if (isChange) this.renderPopover();
    } else if (f === 'subtitle_sidecar') {
      this.subtitleSidecar = el.value;
      if (isChange) this.renderPopover();
    } else if (f === 'codec') {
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
