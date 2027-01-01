import { msg } from './i18n';
import type { PreviewStateMessage } from './protocol';

export interface PreviewSettingsDeps {
  btnEl: HTMLButtonElement;
  popoverEl: HTMLElement;
  onBeforeOpen?: () => void;
  onApply: (opts: { maxEdge: number; fps: number }) => void;
}

const RES_OPTIONS = [
  { maxEdge: 0, labelKey: 'original' as const },
  { maxEdge: 1920, label: '1080p' },
  { maxEdge: 1280, label: '720p' },
  { maxEdge: 960, label: '540p' },
  { maxEdge: 640, label: '360p' },
];

const FPS_OPTIONS = [15, 24, 30, 60];

export class PreviewSettingsController {
  private readonly deps: PreviewSettingsDeps;
  private open = false;
  private loaded = false;
  private canvasW = 0;
  private canvasH = 0;
  private previewW = 0;
  private previewH = 0;
  private maxEdge = 1280;
  private previewFps = 30;

  constructor(deps: PreviewSettingsDeps) {
    this.deps = deps;
    this.bindEvents();
  }

  public applyState(state: PreviewStateMessage): void {
    const nextLoaded = state.loaded;
    const nextCanvasW = state.width || 0;
    const nextCanvasH = state.height || 0;
    const nextPreviewW = state.preview_width || nextCanvasW;
    const nextPreviewH = state.preview_height || nextCanvasH;
    const nextMaxEdge =
      typeof state.preview_max_edge === 'number' ? state.preview_max_edge : this.maxEdge;
    const nextPreviewFps =
      typeof state.preview_fps === 'number' && state.preview_fps > 0
        ? Math.round(state.preview_fps)
        : state.fps > 0
          ? Math.round(state.fps)
          : this.previewFps;

    const changed =
      nextLoaded !== this.loaded ||
      nextCanvasW !== this.canvasW ||
      nextCanvasH !== this.canvasH ||
      nextPreviewW !== this.previewW ||
      nextPreviewH !== this.previewH ||
      nextMaxEdge !== this.maxEdge ||
      nextPreviewFps !== this.previewFps;

    this.loaded = nextLoaded;
    this.canvasW = nextCanvasW;
    this.canvasH = nextCanvasH;
    this.previewW = nextPreviewW;
    this.previewH = nextPreviewH;
    this.maxEdge = nextMaxEdge;
    this.previewFps = nextPreviewFps;

    if (!this.loaded) {
      this.close();
    }
    if (!changed) return;
    this.renderButton();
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

  private formatResLabel(): string {
    if (this.previewW > 0 && this.previewH > 0) {
      return `${this.previewW}×${this.previewH}`;
    }
    const found = RES_OPTIONS.find((o) => o.maxEdge === this.maxEdge);
    if (found && 'label' in found && found.label) return found.label;
    return msg().previewResOriginal;
  }

  private renderButton(): void {
    const show = this.loaded && this.canvasW > 0 && this.canvasH > 0;
    this.deps.btnEl.hidden = !show;
    if (!show) return;
    const m = msg();
    this.deps.btnEl.textContent = `${m.previewBadge(this.formatResLabel(), this.previewFps)} ▾`;
    this.deps.btnEl.title = m.previewBadgeTitle(this.canvasW, this.canvasH);
  }

  private renderPopover(): void {
    const m = msg();
    const resBtns = RES_OPTIONS.map((opt) => {
      const text = 'label' in opt && opt.label ? opt.label : m.previewResOriginal;
      const active = this.maxEdge === opt.maxEdge ? ' is-active' : '';
      return `<button type="button" class="pill-btn${active}" data-max-edge="${opt.maxEdge}">${text}</button>`;
    }).join('');

    const fpsBtns = FPS_OPTIONS.map((f) => {
      const active = this.previewFps === f ? ' is-active' : '';
      return `<button type="button" class="pill-btn${active}" data-fps="${f}">${f} fps</button>`;
    }).join('');

    this.deps.popoverEl.innerHTML = `
      <div class="pop-header">
        <div class="pop-header-row">
          <span class="pop-title">${m.previewSettingsHeader}</span>
          <button type="button" class="sticky-close-btn" data-action="close" aria-label="${m.close}">×</button>
        </div>
        <span class="pop-hint">${m.previewSettingsHint}</span>
      </div>
      <div class="pop-section">
        <span class="pop-label">${m.previewResLabel}</span>
        <div class="pill-grid">${resBtns}</div>
      </div>
      <div class="pop-section">
        <span class="pop-label">${m.previewFpsLabel}</span>
        <div class="pill-grid">${fpsBtns}</div>
      </div>
    `;

    this.deps.popoverEl.querySelector('[data-action="close"]')?.addEventListener('click', () => {
      this.close();
    });

    this.deps.popoverEl.querySelectorAll<HTMLButtonElement>('[data-max-edge]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextEdge = Number(btn.dataset.maxEdge ?? '1280');
        if (nextEdge === this.maxEdge) return;
        this.maxEdge = nextEdge;
        this.renderPopover();
        this.deps.onApply({ maxEdge: this.maxEdge, fps: this.previewFps });
      });
    });

    this.deps.popoverEl.querySelectorAll<HTMLButtonElement>('[data-fps]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextFps = Number(btn.dataset.fps ?? '30');
        if (nextFps === this.previewFps) return;
        this.previewFps = nextFps;
        this.renderPopover();
        this.deps.onApply({ maxEdge: this.maxEdge, fps: this.previewFps });
      });
    });
  }
}
