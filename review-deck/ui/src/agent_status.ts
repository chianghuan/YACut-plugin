import { msg } from './i18n';

type StatusMode = 'idle' | 'awaiting' | 'editing' | 'stale';

const SOFT_STALE_MS = 2 * 60 * 1000; // 2 minutes -> show gentle stale hint
const HARD_DISMISS_MS = 15 * 60 * 1000; // 15 minutes -> auto-dismiss

function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export class AgentStatusBar {
  private readonly barEl: HTMLElement;
  private readonly textEl: HTMLElement;
  private readonly dismissBtn: HTMLButtonElement;
  private readonly onUpdatedToast: (message: string) => void;

  private mode: StatusMode = 'idle';
  private startedAt = 0;
  private noteCount = 0;
  private tickTimer: number | null = null;

  constructor(deps: {
    barEl: HTMLElement;
    textEl: HTMLElement;
    dismissBtn: HTMLButtonElement;
    onUpdatedToast: (message: string) => void;
  }) {
    this.barEl = deps.barEl;
    this.textEl = deps.textEl;
    this.dismissBtn = deps.dismissBtn;
    this.onUpdatedToast = deps.onUpdatedToast;
    this.dismissBtn.addEventListener('click', () => this.reset());
  }

  public isActive(): boolean {
    return this.mode !== 'idle';
  }

  public showAwaitingPaste(noteCount: number): void {
    this.mode = 'awaiting';
    this.noteCount = noteCount;
    this.startedAt = Date.now();
    this.startTimer();
    this.render();
  }

  public showEditing(noteCount?: number): void {
    if (this.mode !== 'editing') {
      this.startedAt = Date.now();
    }
    this.mode = 'editing';
    if (typeof noteCount === 'number' && noteCount > 0) {
      this.noteCount = noteCount;
    }
    this.startTimer();
    this.render();
  }

  public markUpdated(): void {
    if (!this.isActive()) return;
    this.reset();
    this.onUpdatedToast(msg().toastUpdated);
  }

  public refreshLocale(): void {
    this.dismissBtn.title = msg().close;
    this.dismissBtn.setAttribute('aria-label', msg().close);
    if (this.mode !== 'idle') {
      this.render();
    }
  }

  public reset(): void {
    this.mode = 'idle';
    this.startedAt = 0;
    this.noteCount = 0;
    this.stopTimer();
    this.barEl.hidden = true;
    this.barEl.removeAttribute('data-mode');
  }

  private startTimer(): void {
    this.stopTimer();
    this.tickTimer = window.setInterval(() => this.render(), 1000);
  }

  private stopTimer(): void {
    if (this.tickTimer !== null) {
      window.clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }

  private render(): void {
    if (this.mode === 'idle') {
      this.barEl.hidden = true;
      return;
    }
    const elapsed = Date.now() - this.startedAt;
    if (elapsed >= HARD_DISMISS_MS) {
      this.reset();
      return;
    }

    const displayMode: StatusMode = elapsed >= SOFT_STALE_MS ? 'stale' : this.mode;
    this.barEl.dataset.mode = displayMode;
    this.barEl.hidden = false;

    const clock = formatElapsed(elapsed);
    const m = msg();
    if (displayMode === 'stale') {
      this.textEl.textContent = m.statusStale(clock);
    } else if (displayMode === 'awaiting') {
      this.textEl.textContent = m.statusAwaiting;
    } else if (this.noteCount > 0) {
      this.textEl.textContent = m.statusEditingCount(this.noteCount, clock);
    } else {
      this.textEl.textContent = m.statusEditingGeneric(clock);
    }
  }
}
