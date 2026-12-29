import { getLocale } from './i18n';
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

interface ToolCopy {
  bg: string;
  cover: string;
  soon: string;
  ratioTitle: string;
  ratioHint: string;
  bgTitle: string;
  bgHint: string;
  bgItems: readonly string[];
  coverTitle: string;
  coverHint: string;
  coverItems: readonly string[];
}

function getToolCopy(): ToolCopy {
  const loc = getLocale();
  if (loc === 'zh-CN') {
    return {
      bg: '背景',
      cover: '封面',
      soon: '即将支持',
      ratioTitle: '画布比例',
      ratioHint: '一键切换横屏 / 竖屏 / 方形画布比例',
      bgTitle: '画布背景',
      bgHint: '横屏入竖屏等场景下的画布背景填充',
      bgItems: ['纯色 / 渐变', '自定义图片', '高斯模糊主画面', '呼吸动效'],
      coverTitle: '视频封面',
      coverHint: '从时间轴抽帧或生成封面排版',
      coverItems: ['当前帧设为封面', '智能推荐关键帧', '封面标题模板'],
    };
  }
  if (loc === 'zh-TW') {
    return {
      bg: '背景',
      cover: '封面',
      soon: '即將支援',
      ratioTitle: '畫布比例',
      ratioHint: '一鍵切換橫式 / 直式 / 方形畫布比例',
      bgTitle: '畫布背景',
      bgHint: '橫片入直式畫布等情境的背景填充',
      bgItems: ['純色 / 漸層', '自訂圖片', '高斯模糊主畫面', '呼吸動效'],
      coverTitle: '影片封面',
      coverHint: '從時間軸擷取或套用封面排版',
      coverItems: ['目前影格設為封面', '智慧推薦關鍵影格', '封面標題範本'],
    };
  }
  return {
    bg: 'Background',
    cover: 'Cover',
    soon: 'Soon',
    ratioTitle: 'Canvas Aspect Ratio',
    ratioHint: 'Switch between landscape, vertical, and square canvases',
    bgTitle: 'Canvas Background',
    bgHint: 'Background fill when footage aspect differs from canvas',
    bgItems: ['Solid / Gradient', 'Image', 'Blurred Main Frame', 'Breathing Motion'],
    coverTitle: 'Video Cover',
    coverHint: 'Pick a frame from the timeline or style a thumbnail cover',
    coverItems: ['Use Current Frame', 'Smart Keyframe Pick', 'Title Cover Template'],
  };
}

interface RatioOption {
  ratio: string;
  zh: string;
  en: string;
}

const RATIO_OPTIONS: readonly RatioOption[] = [
  // Mainstream internet & social first
  { ratio: '16:9', zh: '横屏标准', en: 'Landscape' },
  { ratio: '9:16', zh: '竖屏短视频', en: 'Vertical' },
  { ratio: '3:4', zh: '小红书竖版', en: 'Portrait' },
  { ratio: '4:5', zh: '社媒竖屏', en: 'Social Feed' },
  { ratio: '1:1', zh: '方形', en: 'Square' },
  // Cinema & broadcast ordered by commonality
  { ratio: '2.35:1', zh: '电影宽银幕', en: 'CinemaScope' },
  { ratio: '2.39:1', zh: 'DCI 变形宽幕', en: 'DCI Scope' },
  { ratio: '1.85:1', zh: '院线标准', en: 'DCI Flat' },
  { ratio: '21:9', zh: '超宽带鱼屏', en: 'Ultrawide' },
  { ratio: '4:3', zh: '电视 / 复古', en: 'Classic TV' },
  { ratio: '1.43:1', zh: 'IMAX 巨幕', en: 'IMAX' },
];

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
    const copy = getToolCopy();
    this.deps.ratioBtnEl.textContent = `${formatAspectRatio(this.canvasW, this.canvasH)} ▾`;
    this.deps.bgBtnEl.textContent = copy.bg;
    this.deps.coverBtnEl.textContent = copy.cover;
  }

  private renderPopover(): void {
    if (!this.activeTab) return;
    const copy = getToolCopy();
    const isZh = getLocale().startsWith('zh');
    const currentRatio = formatAspectRatio(this.canvasW, this.canvasH);

    if (this.activeTab === 'ratio') {
      const ratioHtml = RATIO_OPTIONS.map((item) => {
        const active = item.ratio === currentRatio ? ' is-active' : '';
        const tag = isZh ? item.zh : item.en;
        return `<button type="button" class="pill-btn ratio-pill${active}" disabled><span>${item.ratio}</span><span class="ratio-pill-tag">${tag}</span></button>`;
      }).join('');
      this.deps.popoverEl.innerHTML = `
        <div class="pop-header">
          <div class="pop-header-row">
            <span class="pop-title">${copy.ratioTitle}<span class="coming-soon-tag">${copy.soon}</span></span>
            <button type="button" class="sticky-close-btn" data-action="close" aria-label="Close">×</button>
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
          <button type="button" class="sticky-close-btn" data-action="close" aria-label="Close">×</button>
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
