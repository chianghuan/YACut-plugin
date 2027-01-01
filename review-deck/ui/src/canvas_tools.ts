import type { VideoRectCss } from './canvas_renderer';
import { getLocale, msg } from './i18n';
import {
  getCanvasOverlayToolsCopy,
  getCanvasToolsCopy,
  RATIO_KEYS,
} from './i18n/canvas_tools_i18n';
import type { PreviewStateMessage } from './protocol';

export interface CanvasToolsDeps {
  groupEl: HTMLElement;
  ratioBtnEl: HTMLButtonElement;
  bgBtnEl: HTMLButtonElement;
  coverBtnEl: HTMLButtonElement;
  popoverEl: HTMLElement;
  onBeforeOpen?: () => void;
  onSetCanvasAspect?: (width: number, height: number) => void;
}

type ToolTab = 'ratio' | 'bg' | 'cover';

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

export class CanvasToolsController {
  private readonly deps: CanvasToolsDeps;
  private loaded = false;
  private canvasW = 0;
  private canvasH = 0;
  private activeTab: ToolTab | null = null;

  constructor(deps: CanvasToolsDeps) {
    this.deps = deps;
    this.bindEvents();
    this.renderButtons();
  }

  public applyState(state: PreviewStateMessage): void {
    const nextLoaded = state.loaded;
    const nextW = state.width || 0;
    const nextH = state.height || 0;
    const changed =
      nextLoaded !== this.loaded || nextW !== this.canvasW || nextH !== this.canvasH;
    this.loaded = nextLoaded;
    this.canvasW = nextW;
    this.canvasH = nextH;
    if (!this.loaded) {
      this.close();
    }
    if (!changed) return;
    this.renderButtons();
    if (this.activeTab) {
      this.renderPopover();
    }
  }

  public refreshLocale(): void {
    this.renderButtons();
    if (this.activeTab) {
      this.renderPopover();
    }
  }

  public get isOpen(): boolean {
    return this.activeTab !== null;
  }

  public close(): void {
    if (!this.activeTab) return;
    this.activeTab = null;
    this.deps.popoverEl.hidden = true;
    this.syncActiveButtonClass();
  }

  private bindEvents(): void {
    const toggle = (tab: ToolTab) => (ev: MouseEvent) => {
      ev.stopPropagation();
      if (!this.loaded) return;
      if (this.activeTab === tab) {
        this.close();
        return;
      }
      this.deps.onBeforeOpen?.();
      this.activeTab = tab;
      this.syncActiveButtonClass();
      this.renderPopover();
      this.deps.popoverEl.hidden = false;
    };

    this.deps.ratioBtnEl.addEventListener('click', toggle('ratio'));
    this.deps.bgBtnEl.addEventListener('click', toggle('bg'));
    this.deps.coverBtnEl.addEventListener('click', toggle('cover'));

    document.addEventListener('pointerdown', (ev) => {
      if (!this.activeTab) return;
      const target = ev.target as Node | null;
      if (target && this.deps.groupEl.contains(target)) return;
      this.close();
    });

    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && this.activeTab) {
        this.close();
      }
    });
  }

  private syncActiveButtonClass(): void {
    this.deps.ratioBtnEl.classList.toggle('is-active', this.activeTab === 'ratio');
    this.deps.bgBtnEl.classList.toggle('is-active', this.activeTab === 'bg');
    this.deps.coverBtnEl.classList.toggle('is-active', this.activeTab === 'cover');
  }

  private renderButtons(): void {
    const show = this.loaded && this.canvasW > 0 && this.canvasH > 0;
    this.deps.groupEl.hidden = !show;
    if (!show) return;
    const copy = getCanvasToolsCopy(getLocale());
    this.deps.ratioBtnEl.textContent = `${formatAspectRatio(this.canvasW, this.canvasH)} ▾`;
    this.deps.bgBtnEl.textContent = copy.bg;
    this.deps.coverBtnEl.textContent = copy.cover;
  }

  private renderPopover(): void {
    if (!this.activeTab) return;
    const copy = getCanvasToolsCopy(getLocale());
    const closeLabel = msg().close;
    const currentRatio = formatAspectRatio(this.canvasW, this.canvasH);

    if (this.activeTab === 'ratio') {
      const ratioHtml = RATIO_KEYS.map((ratio) => {
        const active = ratio === currentRatio ? ' is-active' : '';
        const tag = copy.ratioTags[ratio] ?? '';
        const dims = RATIO_PRESET_DIMENSIONS[ratio];
        const attrs = dims
          ? ` data-width="${dims.width}" data-height="${dims.height}" title="${dims.width}×${dims.height}"`
          : ' disabled';
        return `<button type="button" class="pill-btn ratio-pill${active}"${attrs}><span>${ratio}</span><span class="ratio-pill-tag">${tag}</span></button>`;
      }).join('');
      this.deps.popoverEl.innerHTML = `
        <div class="pop-header">
          <div class="pop-header-row">
            <span class="pop-title">${copy.ratioTitle}</span>
            <button type="button" class="sticky-close-btn" data-action="close" aria-label="${closeLabel}">×</button>
          </div>
          <span class="pop-hint">${copy.ratioHint} (${this.canvasW}×${this.canvasH})</span>
        </div>
        <div class="ratio-grid">${ratioHtml}</div>
      `;
      this.deps.popoverEl.querySelector('[data-action="close"]')?.addEventListener('click', () => {
        this.close();
      });
      const ratioBtns = this.deps.popoverEl.querySelectorAll<HTMLButtonElement>('.ratio-pill');
      for (const btn of ratioBtns) {
        btn.addEventListener('click', () => {
          const w = Number(btn.dataset.width);
          const h = Number(btn.dataset.height);
          if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
            this.deps.onSetCanvasAspect?.(w, h);
            this.close();
          }
        });
      }
      return;
    }

    const title = this.activeTab === 'bg' ? copy.bgTitle : copy.coverTitle;
    const hint = this.activeTab === 'bg' ? copy.bgHint : copy.coverHint;
    const pills = this.activeTab === 'bg' ? copy.bgItems : copy.coverItems;
    const pillHtml = pills
      .map((item) => `<button type="button" class="pill-btn" disabled>${item}</button>`)
      .join('');

    this.deps.popoverEl.innerHTML = `
      <div class="pop-header">
        <div class="pop-header-row">
          <span class="pop-title">${title}<span class="coming-soon-tag">${copy.soon}</span></span>
          <button type="button" class="sticky-close-btn" data-action="close" aria-label="${closeLabel}">×</button>
        </div>
        <span class="pop-hint">${hint}</span>
      </div>
      <div class="pill-grid">${pillHtml}</div>
    `;
    this.deps.popoverEl.querySelector('[data-action="close"]')?.addEventListener('click', () => {
      this.close();
    });
  }
}

export type SafeAreaMode = 'off' | '16:9' | '9:16';

export interface SafeAreaOverlayDeps {
  groupEl: HTMLElement;
  btnEl: HTMLButtonElement;
  svgEl: SVGSVGElement;
  getVideoRectCss: () => VideoRectCss | null;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
  text?: string,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  if (text !== undefined) {
    el.textContent = text;
  }
  return el;
}

export class SafeAreaOverlayController {
  private readonly deps: SafeAreaOverlayDeps;
  private loaded = false;
  private mode: SafeAreaMode = 'off';

  constructor(deps: SafeAreaOverlayDeps) {
    this.deps = deps;
    this.deps.btnEl.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (!this.loaded) return;
      this.cycleMode();
    });
    this.renderButton();
    this.renderOverlay();
  }

  public setLoaded(loaded: boolean): void {
    this.loaded = loaded;
    this.deps.groupEl.hidden = !loaded;
    if (!loaded) {
      this.renderOverlay();
    }
    this.renderButton();
  }

  public cycleMode(): void {
    if (this.mode === 'off') {
      this.mode = '16:9';
    } else if (this.mode === '16:9') {
      this.mode = '9:16';
    } else {
      this.mode = 'off';
    }
    this.renderButton();
    this.renderOverlay();
  }

  public reposition(): void {
    this.renderOverlay();
  }

  public refreshLocale(): void {
    this.renderButton();
    this.renderOverlay();
  }

  private renderButton(): void {
    const copy = getCanvasOverlayToolsCopy(getLocale());
    if (this.mode === '16:9') {
      this.deps.btnEl.textContent = copy.safeArea16x9;
    } else if (this.mode === '9:16') {
      this.deps.btnEl.textContent = copy.safeArea9x16;
    } else {
      this.deps.btnEl.textContent = copy.safeAreaOff;
    }
    this.deps.btnEl.title = copy.safeAreaTitle;
    this.deps.btnEl.classList.toggle('is-toggle-on', this.mode !== 'off');
    this.deps.btnEl.setAttribute('aria-pressed', this.mode !== 'off' ? 'true' : 'false');
  }

  private renderOverlay(): void {
    const svg = this.deps.svgEl;
    svg.replaceChildren();
    if (!this.loaded || this.mode === 'off') return;
    const rect = this.deps.getVideoRectCss();
    if (!rect || rect.width <= 4 || rect.height <= 4) return;

    const copy = getCanvasOverlayToolsCopy(getLocale());
    const { x, y, width: w, height: h } = rect;
    const g = svgEl('g', {});

    if (this.mode === '16:9') {
      // Action Safe 90% (5% inset)
      const ax = x + w * 0.05;
      const ay = y + h * 0.05;
      const aw = w * 0.9;
      const ah = h * 0.9;
      g.appendChild(
        svgEl('rect', {
          x: ax,
          y: ay,
          width: aw,
          height: ah,
          class: 'safe-area-action',
        }),
      );
      g.appendChild(
        svgEl('text', { x: ax + 6, y: ay + 12, class: 'safe-area-label' }, copy.safeActionLabel),
      );

      // Title Safe 80% (10% inset)
      const tx = x + w * 0.1;
      const ty = y + h * 0.1;
      const tw = w * 0.8;
      const th = h * 0.8;
      g.appendChild(
        svgEl('rect', {
          x: tx,
          y: ty,
          width: tw,
          height: th,
          class: 'safe-area-title',
        }),
      );
      g.appendChild(
        svgEl('text', { x: tx + 6, y: ty + 12, class: 'safe-area-label' }, copy.safeTitleLabel),
      );

      // Subtle center crosshair
      const cx = x + w / 2;
      const cy = y + h / 2;
      const arm = Math.min(10, Math.max(5, Math.min(w, h) * 0.02));
      g.appendChild(
        svgEl('line', { x1: cx - arm, y1: cy, x2: cx + arm, y2: cy, class: 'safe-area-crosshair' }),
      );
      g.appendChild(
        svgEl('line', { x1: cx, y1: cy - arm, x2: cx, y2: cy + arm, class: 'safe-area-crosshair' }),
      );
    } else if (this.mode === '9:16') {
      // If previewing a wider-than-9:16 canvas (e.g. 16:9 landscape), render a centered 9:16
      // vertical crop frame with dimmed side wings and place the Reels/TikTok UI guides inside it.
      const targetAspect = 9 / 16;
      const isWiderThanVertical = w / h > targetAspect + 0.05;
      const fx = isWiderThanVertical ? x + (w - h * targetAspect) / 2 : x;
      const fw = isWiderThanVertical ? h * targetAspect : w;
      const fy = y;
      const fh = h;

      if (isWiderThanVertical) {
        const wingW = Math.max(0, fx - x);
        if (wingW > 1) {
          g.appendChild(
            svgEl('rect', { x, y, width: wingW, height: h, class: 'safe-area-crop-mask' }),
          );
          g.appendChild(
            svgEl('rect', {
              x: fx + fw,
              y,
              width: wingW,
              height: h,
              class: 'safe-area-crop-mask',
            }),
          );
        }
        g.appendChild(
          svgEl('rect', {
            x: fx,
            y: fy,
            width: fw,
            height: fh,
            class: 'safe-area-crop-border',
          }),
        );
      }

      // Reels / TikTok / Shorts safe zones inside the 9:16 frame
      const topH = fh * 0.13;
      const bottomH = fh * 0.22;
      const rightW = fw * 0.16;
      const rightTop = fy + fh * 0.38;
      const rightH = fh * 0.4;

      // Top danger zone
      g.appendChild(svgEl('rect', { x: fx, y: fy, width: fw, height: topH, class: 'safe-area-danger' }));
      g.appendChild(
        svgEl('text', { x: fx + 6, y: fy + topH - 5, class: 'safe-area-label' }, copy.safeTopUiLabel),
      );

      // Bottom caption / nav danger zone
      const botY = fy + fh - bottomH;
      g.appendChild(
        svgEl('rect', { x: fx, y: botY, width: fw, height: bottomH, class: 'safe-area-danger' }),
      );
      g.appendChild(
        svgEl('text', { x: fx + 6, y: botY + 13, class: 'safe-area-label' }, copy.safeCaptionLabel),
      );

      // Right action-button rail
      const railX = fx + fw - rightW;
      g.appendChild(
        svgEl('rect', {
          x: railX,
          y: rightTop,
          width: rightW,
          height: rightH,
          class: 'safe-area-danger',
        }),
      );
      g.appendChild(
        svgEl(
          'text',
          { x: railX + 3, y: rightTop + 12, class: 'safe-area-label' },
          copy.safeActionsLabel,
        ),
      );

      // Core safe zone box
      const safeX = fx + fw * 0.04;
      const safeY = fy + topH;
      const safeW = fw - fw * 0.04 - rightW;
      const safeH = fh - topH - bottomH;
      if (safeW > 10 && safeH > 10) {
        g.appendChild(
          svgEl('rect', {
            x: safeX,
            y: safeY,
            width: safeW,
            height: safeH,
            class: 'safe-area-zone',
          }),
        );
        g.appendChild(
          svgEl(
            'text',
            { x: safeX + 6, y: safeY + 14, class: 'safe-area-label' },
            copy.safeZoneLabel,
          ),
        );
      }
    }

    svg.appendChild(g);
  }
}
