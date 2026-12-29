import { getLocale, msg } from './i18n';
import { getCanvasToolsCopy, RATIO_KEYS } from './i18n/canvas_tools_i18n';
import type { PreviewStateMessage } from './protocol';

export interface CanvasToolsDeps {
  groupEl: HTMLElement;
  ratioBtnEl: HTMLButtonElement;
  bgBtnEl: HTMLButtonElement;
  coverBtnEl: HTMLButtonElement;
  popoverEl: HTMLElement;
  onBeforeOpen?: () => void;
}

type ToolTab = 'ratio' | 'bg' | 'cover';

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
    this.loaded = state.loaded;
    this.canvasW = state.width || 0;
    this.canvasH = state.height || 0;
    if (!this.loaded) {
      this.close();
    }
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
        return `<button type="button" class="pill-btn ratio-pill${active}" disabled><span>${ratio}</span><span class="ratio-pill-tag">${tag}</span></button>`;
      }).join('');
      this.deps.popoverEl.innerHTML = `
        <div class="pop-header">
          <div class="pop-header-row">
            <span class="pop-title">${copy.ratioTitle}<span class="coming-soon-tag">${copy.soon}</span></span>
            <button type="button" class="sticky-close-btn" data-action="close" aria-label="${closeLabel}">×</button>
          </div>
          <span class="pop-hint">${copy.ratioHint} (${this.canvasW}×${this.canvasH})</span>
        </div>
        <div class="ratio-grid">${ratioHtml}</div>
      `;
      this.deps.popoverEl.querySelector('[data-action="close"]')?.addEventListener('click', () => {
        this.close();
      });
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
