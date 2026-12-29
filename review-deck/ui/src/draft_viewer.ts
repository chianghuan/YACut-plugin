import { copyTextToClipboard, escapeHtml } from './export_catalog';
import { msg } from './i18n';
import type { DraftJsonMessage } from './protocol';

export interface DraftViewerDeps {
  triggerBtn: HTMLButtonElement;
  modalEl: HTMLElement;
  onBeforeOpen?: () => void;
  onRequestDraftJson: () => void;
}

function highlightJsonHtml(raw: string): string {
  const escaped = escapeHtml(raw);
  return escaped.replace(
    /(&quot;(?:\\u[0-9a-fA-F]{4}|\\[^u]|[^\\&])*?&quot;|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
    (token, _g1, offset: number, full: string) => {
      if (token.startsWith('&quot;')) {
        const after = full.slice(offset + token.length).trimStart();
        if (after.startsWith(':')) {
          return `<span class="dj-key">${token}</span>`;
        }
        return `<span class="dj-str">${token}</span>`;
      }
      if (token === 'true' || token === 'false') {
        return `<span class="dj-bool">${token}</span>`;
      }
      if (token === 'null') {
        return `<span class="dj-null">${token}</span>`;
      }
      return `<span class="dj-num">${token}</span>`;
    },
  );
}

function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export class DraftViewerModal {
  private readonly deps: DraftViewerDeps;
  private open = false;
  private loaded = false;
  private loading = false;
  private draftPath = '';
  private content = '';
  private error: string | null = null;

  constructor(deps: DraftViewerDeps) {
    this.deps = deps;
    this.bindEvents();
  }

  public get isOpen(): boolean {
    return this.open;
  }

  public setLoaded(loaded: boolean, draftPath = ''): void {
    this.loaded = loaded;
    this.draftPath = draftPath;
    if (!loaded) {
      this.content = '';
      this.error = null;
      this.close();
    }
  }

  public applyDraftJson(res: DraftJsonMessage): void {
    this.loading = false;
    this.draftPath = res.draft_path || this.draftPath;
    this.content = res.content || '';
    this.error = res.error;
    if (this.open) {
      this.render();
    }
  }

  public refreshLocale(): void {
    if (this.open) {
      this.render();
    }
  }

  public close(): void {
    if (!this.open) return;
    this.open = false;
    this.deps.modalEl.hidden = true;
    this.deps.modalEl.innerHTML = '';
    this.deps.triggerBtn.setAttribute('aria-expanded', 'false');
  }

  private openModal(): void {
    if (!this.loaded) return;
    this.deps.onBeforeOpen?.();
    this.open = true;
    this.loading = true;
    this.error = null;
    this.deps.triggerBtn.setAttribute('aria-expanded', 'true');
    this.deps.modalEl.hidden = false;
    this.render();
    this.deps.onRequestDraftJson();
  }

  private bindEvents(): void {
    this.deps.triggerBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (!this.loaded) return;
      if (this.open) {
        this.close();
      } else {
        this.openModal();
      }
    });

    this.deps.modalEl.addEventListener('pointerdown', (ev) => {
      if (ev.target === this.deps.modalEl) {
        this.close();
      }
    });

    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && this.open) {
        ev.preventDefault();
        this.close();
      }
    });
  }

  private render(): void {
    const m = msg();
    const lines = this.content ? this.content.split('\n').length : 0;
    const bytes = this.content ? new TextEncoder().encode(this.content).length : 0;
    const stats =
      !this.loading && !this.error && this.content ? `${lines} L · ${formatByteSize(bytes)}` : '';

    let bodyHtml = '';
    if (this.loading) {
      bodyHtml = `<div class="draft-viewer-state">${escapeHtml(m.draftLoading)}</div>`;
    } else if (this.error) {
      bodyHtml = `<div class="draft-viewer-state is-error">${escapeHtml(m.draftLoadFailed(this.error))}</div>`;
    } else {
      bodyHtml = `<pre class="draft-json-code" tabindex="0"><code>${highlightJsonHtml(this.content)}</code></pre>`;
    }

    this.deps.modalEl.innerHTML = `
      <div class="draft-viewer-dialog" role="document">
        <div class="draft-viewer-header">
          <div class="draft-viewer-title-group">
            <span class="draft-viewer-title">${escapeHtml(m.draftViewerTitle)}</span>
            <span class="draft-readonly-badge">${escapeHtml(m.draftReadOnlyTag)}</span>
            ${stats ? `<span class="draft-viewer-stats">${escapeHtml(stats)}</span>` : ''}
          </div>
          <div class="draft-viewer-actions">
            <button type="button" class="draft-copy-btn" data-action="copy-json" ${!this.content || this.loading ? 'disabled' : ''}>${escapeHtml(m.draftCopyJson)}</button>
            <button type="button" class="sticky-close-btn" data-action="close" aria-label="${escapeHtml(m.close)}">×</button>
          </div>
        </div>
        ${this.draftPath ? `<div class="draft-viewer-path" title="${escapeHtml(this.draftPath)}">${escapeHtml(this.draftPath)}</div>` : ''}
        <div class="draft-viewer-body">${bodyHtml}</div>
      </div>
    `;

    this.deps.modalEl.querySelector('[data-action="close"]')?.addEventListener('click', () => {
      this.close();
    });

    const copyBtn = this.deps.modalEl.querySelector<HTMLButtonElement>('[data-action="copy-json"]');
    copyBtn?.addEventListener('click', () => {
      if (!this.content) return;
      void copyTextToClipboard(this.content).then((ok) => {
        if (!ok) return;
        copyBtn.textContent = `✓ ${m.exportCopied}`;
        copyBtn.classList.add('is-copied');
        window.setTimeout(() => {
          copyBtn.textContent = m.draftCopyJson;
          copyBtn.classList.remove('is-copied');
        }, 1500);
      });
    });
  }
}
