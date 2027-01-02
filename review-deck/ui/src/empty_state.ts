import { getLocale, type Locale } from './i18n';
import type { ConnectionStatus } from './ws_client';

const RECENT_STORAGE_KEY = 'yacut.reviewDeck.recentDrafts.v1';
const MAX_RECENT_DRAFTS = 5;

export interface EmptyStateDeps {
  rootEl: HTMLElement;
  appShellEl: HTMLElement;
  isMcpHost: () => boolean;
  hasRetryTarget: () => boolean;
  onLoadPath: (draftPath: string, resourceRoot?: string) => void;
  onUnloadWorkspace: () => void;
  onBrowseOpenPath: (initialPath?: string) => void;
  onBrowseOpenFolder: (initialPath?: string) => void;
  onWorkspaceAddMedia: (workspaceDir: string) => void;
  onWorkspaceCreateBlankDraft: (workspaceDir: string) => void;
  onReconnect: () => void;
  onManualConnect: (wsUrl: string, token?: string) => void;
}

interface EmptyStateCopy {
  connectingTitle: string;
  connectingSubtitle: string;
  offlineTitle: string;
  offlineSubtitleMcp: string;
  offlineSubtitleBrowser: string;
  offlinePromptCmd: string;
  reconnectBtnMcp: string;
  retryBtnBrowser: string;
  manualConnectToggle: string;
  manualConnectPlaceholder: string;
  connectBtn: string;
  manualConnectInvalid: string;
  readyTitle: string;
  readySubtitle: string;
  openFolderBtn: string;
  openDraftBtn: string;
  workspaceLabel: string;
  workspaceReadyTitle: string;
  workspaceReadySubtitle: string;
  workspaceClearTitle: string;
  overlayCloseTitle: string;
  workspaceAddMediaBtn: string;
  workspaceCreateBlankBtn: string;
  workspaceNoDraftHint: string;
  workspacePromptMedia: (dir: string) => string;
  workspacePromptCoding: (dir: string) => string;
  quickPromptsHeading: string;
  quickPrompts: readonly string[];
  recentHeading: string;
  manualToggle: string;
  manualPlaceholder: string;
  browseBtn: string;
  loadBtn: string;
  copiedLabel: string;
  clickToCopyTitle: string;
  removeRecentTitle: string;
}

function getEmptyCopy(locale: Locale): EmptyStateCopy {
  if (locale === 'zh-CN') {
    return {
      connectingTitle: '正在连接 YACut 预览服务…',
      connectingSubtitle: '请稍候，正在与本地 preview-server 建立连接。',
      offlineTitle: '未连接到预览服务',
      offlineSubtitleMcp: '本地预览服务当前未运行。点击下方按钮重新启动，或在左侧对话框直接用 /yacut 开始剪辑。',
      offlineSubtitleBrowser: '当前页面未连接到本地预览服务。请在你的 AI Agent 对话框发送下方指令重新打开预览：',
      offlinePromptCmd: '/yacut 打开预览',
      reconnectBtnMcp: '启动 / 重连预览服务',
      retryBtnBrowser: '重试连接',
      manualConnectToggle: '已有预览链接？手动连接',
      manualConnectPlaceholder: '粘贴 http://127.0.0.1:<端口>/?token=…',
      connectBtn: '连接',
      manualConnectInvalid: '请输入完整的预览链接（含端口与 token）。',
      readyTitle: '已就绪，等待加载草稿',
      readySubtitle: '选择一个工作区目录或草稿文件，或在 AI Agent 对话框中用 /yacut 开始创作。',
      openFolderBtn: '打开工作区目录',
      openDraftBtn: '打开草稿 (.json)',
      workspaceLabel: '当前工作区',
      workspaceReadyTitle: '工作区已就绪',
      workspaceReadySubtitle: '当前目录还没有可播放片段。把素材放进该目录，或在 AI Agent 对话框发送下方指令即可开始创作：',
      workspaceClearTitle: '关闭当前工作区',
      overlayCloseTitle: '返回当前草稿',
      workspaceAddMediaBtn: '添加素材',
      workspaceCreateBlankBtn: '创建空白草稿',
      workspaceNoDraftHint: '该目录尚未包含 draft.json，已设为当前工作区。',
      workspacePromptMedia: (dir: string) => `/yacut 在工作区 ${dir} 中分析素材、创建草稿并打开预览`,
      workspacePromptCoding: (dir: string) => `/yacut 在工作区 ${dir} 中生成一个纯代码驱动的 Coding Video 并打开预览`,
      quickPromptsHeading: '试试这样对 Agent 说（点击复制）',
      quickPrompts: [
        '/yacut 帮我创建一个工作区目录，构造一个基本的单素材草稿，拉起 yacut 插件。',
        '/yacut 用一段音频生成一个中英双语 Coding Video 并打开预览。',
      ],
      recentHeading: '最近打开',
      manualToggle: '手动加载本地路径',
      manualPlaceholder: '输入本地 draft.json 或音视频绝对路径…',
      browseBtn: '浏览…',
      loadBtn: '加载',
      copiedLabel: '已复制',
      clickToCopyTitle: '点击复制指令',
      removeRecentTitle: '从最近列表移除',
    };
  }
  if (locale === 'zh-TW') {
    return {
      connectingTitle: '正在連線至 YACut 預覽服務…',
      connectingSubtitle: '請稍候，正在與本機 preview-server 建立連線。',
      offlineTitle: '尚未連線至預覽服務',
      offlineSubtitleMcp: '本機預覽服務目前未執行。點擊下方按鈕重新啟動，或在左側對話框直接以 /yacut 開始剪輯。',
      offlineSubtitleBrowser: '目前頁面未連線至本機預覽服務。請在你的 AI Agent 對話框傳送以下指令重新開啟預覽：',
      offlinePromptCmd: '/yacut 開啟預覽',
      reconnectBtnMcp: '啟動 / 重新連線預覽服務',
      retryBtnBrowser: '重試連線',
      manualConnectToggle: '已有預覽連結？手動連線',
      manualConnectPlaceholder: '貼上 http://127.0.0.1:<連接埠>/?token=…',
      connectBtn: '連線',
      manualConnectInvalid: '請輸入完整的預覽連結（含連接埠與 token）。',
      readyTitle: '已就緒，等待載入草稿',
      readySubtitle: '選擇工作區目錄或草稿檔案，或在 AI Agent 對話框中以 /yacut 開始創作。',
      openFolderBtn: '開啟工作區目錄',
      openDraftBtn: '開啟草稿 (.json)',
      workspaceLabel: '目前工作區',
      workspaceReadyTitle: '工作區已就緒',
      workspaceReadySubtitle: '目前目錄還沒有可播放片段。將素材放進此目錄，或在 AI Agent 對話框傳送下方指令即可開始創作：',
      workspaceClearTitle: '關閉目前工作區',
      overlayCloseTitle: '返回目前草稿',
      workspaceAddMediaBtn: '新增素材',
      workspaceCreateBlankBtn: '建立空白草稿',
      workspaceNoDraftHint: '該目錄尚未包含 draft.json，已設為目前工作區。',
      workspacePromptMedia: (dir: string) => `/yacut 在工作區 ${dir} 中分析素材、建立草稿並開啟預覽`,
      workspacePromptCoding: (dir: string) => `/yacut 在工作區 ${dir} 中生成一段純程式碼驅動的 Coding Video 並開啟預覽`,
      quickPromptsHeading: '試試這樣對 Agent 說（點擊複製）',
      quickPrompts: [
        '/yacut 幫我建立一個工作區目錄，構造基本的單素材草稿並開啟 yacut 外掛。',
        '/yacut 用一段音訊生成雙語 Coding Video 並開啟預覽。',
      ],
      recentHeading: '最近開啟',
      manualToggle: '手動載入本機路徑',
      manualPlaceholder: '輸入本機 draft.json 或影音絕對路徑…',
      browseBtn: '瀏覽…',
      loadBtn: '載入',
      copiedLabel: '已複製',
      clickToCopyTitle: '點擊複製指令',
      removeRecentTitle: '從最近列表移除',
    };
  }
  return {
    connectingTitle: 'Connecting to YACut Preview Server…',
    connectingSubtitle: 'Establishing a live session with the local preview-server.',
    offlineTitle: 'Preview Server Offline',
    offlineSubtitleMcp: 'The local preview server is not running. Start it below, or begin editing with /yacut in your Agent session.',
    offlineSubtitleBrowser: 'This tab is not connected to a local preview server. Ask your AI Agent to reopen the preview:',
    offlinePromptCmd: '/yacut open preview',
    reconnectBtnMcp: 'Start / Reconnect Preview Server',
    retryBtnBrowser: 'Retry Connection',
    manualConnectToggle: 'Have a preview URL? Connect manually',
    manualConnectPlaceholder: 'Paste http://127.0.0.1:<port>/?token=…',
    connectBtn: 'Connect',
    manualConnectInvalid: 'Paste a full preview URL including port and token.',
    readyTitle: 'Ready for Your Draft',
    readySubtitle: 'Open a workspace folder or draft .json, or use /yacut in your AI Agent session to start editing.',
    openFolderBtn: 'Open Workspace Folder',
    openDraftBtn: 'Open Draft (.json)',
    workspaceLabel: 'Workspace',
    workspaceReadyTitle: 'Workspace Ready',
    workspaceReadySubtitle: 'No playable clips in this folder yet. Drop media here or send a prompt below to your AI Agent to start:',
    workspaceClearTitle: 'Close workspace',
    overlayCloseTitle: 'Return to current draft',
    workspaceAddMediaBtn: 'Add Media',
    workspaceCreateBlankBtn: 'Create Blank Draft',
    workspaceNoDraftHint: 'No draft.json in this folder yet — bound as your active workspace.',
    workspacePromptMedia: (dir: string) => `/yacut Inspect media in workspace ${dir}, author draft.json, and open preview`,
    workspacePromptCoding: (dir: string) => `/yacut Generate a procedural Coding Video in workspace ${dir} and open preview`,
    quickPromptsHeading: 'Try asking your Agent (click to copy)',
    quickPrompts: [
      '/yacut Create a workspace directory, build a basic single-clip draft, and open the YACut plugin.',
      '/yacut Generate a procedural Coding Video from an audio file and open preview.',
    ],
    recentHeading: 'Recent Drafts',
    manualToggle: 'Load local path manually',
    manualPlaceholder: 'Enter local draft.json or media path…',
    browseBtn: 'Browse…',
    loadBtn: 'Load',
    copiedLabel: 'Copied',
    clickToCopyTitle: 'Click to copy prompt',
    removeRecentTitle: 'Remove from recent',
  };
}

function splitPathDisplay(fullPath: string): { name: string; parent: string } {
  const normalized = fullPath.replace(/\\/g, '/').replace(/\/+$/, '');
  const parts = normalized.split('/');
  const name = parts.pop() || fullPath;
  const parent = parts.length > 0 ? parts.slice(-2).join('/') : '';
  return { name, parent };
}

function readRecentDrafts(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, MAX_RECENT_DRAFTS);
  } catch {
    return [];
  }
}

function writeRecentDrafts(paths: string[]): void {
  try {
    window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(paths.slice(0, MAX_RECENT_DRAFTS)));
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

function parseManualConnectInput(raw: string): { wsUrl: string; token?: string } | null {
  const text = raw.trim();
  if (!text) return null;

  if (/^(https?|wss?):\/\//i.test(text)) {
    try {
      const u = new URL(text);
      const token = u.searchParams.get('token') ?? undefined;
      const wsProto = u.protocol === 'https:' || u.protocol === 'wss:' ? 'wss:' : 'ws:';
      const wsPath = u.pathname && u.pathname !== '/' ? u.pathname : '/ws';
      return { wsUrl: `${wsProto}//${u.host}${wsPath}`, token };
    } catch {
      return null;
    }
  }

  if (
    (window.location.protocol === 'http:' || window.location.protocol === 'https:') &&
    window.location.host &&
    !/\s/.test(text)
  ) {
    const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return { wsUrl: `${wsProto}//${window.location.host}/ws`, token: text };
  }

  return null;
}

const BRAND_ICON_SVG = `<svg viewBox="0 0 512 512" width="44" height="44" aria-hidden="true">
  <defs>
    <linearGradient id="yc-es-bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#141D30" />
      <stop offset="100%" stop-color="#05070E" />
    </linearGradient>
    <linearGradient id="yc-es-l" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#7DD3FC" />
      <stop offset="45%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#0284C7" />
    </linearGradient>
    <linearGradient id="yc-es-r" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FDBA74" />
      <stop offset="35%" stop-color="#FF5436" />
      <stop offset="100%" stop-color="#EC4899" />
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="118" fill="url(#yc-es-bg)" stroke="#2A364F" stroke-width="10" />
  <g transform="translate(0, 12)">
    <rect x="52" y="108" width="68" height="34" rx="9" fill="url(#yc-es-l)" />
    <rect x="138" y="108" width="78" height="34" rx="9" fill="url(#yc-es-l)" />
    <path d="M 234 108 L 326 108 L 319 142 L 234 142 Z" fill="url(#yc-es-l)" />
    <path d="M 52 162 L 315 162 L 283 324 L 52 324 Z" fill="url(#yc-es-l)" />
    <rect x="52" y="344" width="68" height="34" rx="9" fill="url(#yc-es-l)" />
    <rect x="138" y="344" width="78" height="34" rx="9" fill="url(#yc-es-l)" />
    <path d="M 234 344 L 279 344 L 272 378 L 234 378 Z" fill="url(#yc-es-l)" />
  </g>
  <g transform="translate(0, -16)">
    <path d="M 362 108 L 460 108 L 460 142 L 355 142 Z" fill="url(#yc-es-r)" />
    <path d="M 351 162 L 460 162 L 460 324 L 319 324 Z" fill="url(#yc-es-r)" />
    <path d="M 315 344 L 460 344 L 460 378 L 308 378 Z" fill="url(#yc-es-r)" />
  </g>
</svg>`;

export class EmptyStateController {
  private readonly deps: EmptyStateDeps;
  private connStatus: ConnectionStatus = 'connecting';
  private hasBeenOffline = false;
  private loaded = false;
  private hasPlayableContent = false;
  private lastLoadedDraftPath = '';
  private switcherOpen = false;
  private manualExpanded = false;
  private manualDraftText = '';
  private manualConnectExpanded = true;
  private manualConnectText = '';
  private manualConnectError = '';
  private activeWorkspacePath = '';
  private workspaceNotice = '';
  private loadError = '';
  private recentDrafts: string[] = readRecentDrafts();

  constructor(deps: EmptyStateDeps) {
    this.deps = deps;
    this.syncShellEmptyClass();
    this.deps.rootEl.addEventListener('click', (e) => {
      if (e.target === this.deps.rootEl && this.switcherOpen) {
        this.closeSwitcher();
      }
    });
    this.render();
  }

  public setConnectionStatus(status: ConnectionStatus): void {
    if (this.connStatus === status) return;
    const prev = this.connStatus;
    this.connStatus = status;
    if (status === 'disconnected') {
      this.hasBeenOffline = true;
    } else if (status === 'connected') {
      this.hasBeenOffline = false;
    }

    // Never tear down the offline card (especially the manual URL/token input!) during
    // background reconnect retries (`disconnected` <-> `connecting`). Just update the status dot.
    if (
      !this.loaded &&
      this.hasBeenOffline &&
      (status === 'connecting' || status === 'disconnected') &&
      (prev === 'connecting' || prev === 'disconnected') &&
      this.deps.rootEl.querySelector('.es-mode-disconnected')
    ) {
      const ring = this.deps.rootEl.querySelector('.es-status-ring');
      if (ring) {
        ring.className = `es-status-ring is-${status}`;
      }
      return;
    }

    this.render();
  }

  public setLoaded(
    loaded: boolean,
    draftPath?: string,
    errorMessage?: string | null,
    durationNs = 0,
    resourceRoot?: string,
  ): void {
    this.loaded = loaded;
    this.hasPlayableContent = loaded && durationNs > 0;
    const cleanErr =
      errorMessage && errorMessage.trim() && errorMessage.trim() !== 'No draft loaded'
        ? errorMessage.trim()
        : '';

    if (this.hasPlayableContent && draftPath && draftPath.trim()) {
      const normalizedDraft = draftPath.trim();
      const draftChanged = normalizedDraft !== this.lastLoadedDraftPath;
      if (this.switcherOpen) {
        if (cleanErr) {
          // Switching to an invalid .json failed while keeping active session alive.
          this.loadError = cleanErr;
          this.render();
          return;
        }
        if (!draftChanged) {
          // Periodic 100ms playback heartbeat for the SAME active draft — keep switcher open!
          return;
        }
        this.switcherOpen = false;
        this.deps.rootEl.classList.remove('is-switcher-overlay');
        this.deps.rootEl.hidden = true;
      }
      this.lastLoadedDraftPath = normalizedDraft;
      this.loadError = '';
      this.workspaceNotice = '';
      this.recordRecentDraft(normalizedDraft);
    } else if (loaded && !this.hasPlayableContent) {
      // Loaded an empty workspace draft (tracks: [] / duration_ns == 0)
      const ws = (resourceRoot && resourceRoot.trim()) || (draftPath && draftPath.trim()) || '';
      if (ws) {
        this.activeWorkspacePath = ws;
      }
      this.loadError = '';
      this.workspaceNotice = cleanErr;
      this.switcherOpen = false;
      this.deps.rootEl.classList.remove('is-switcher-overlay');
    } else if (!loaded && cleanErr) {
      this.loadError = cleanErr;
    } else if (!loaded) {
      this.loadError = '';
    }

    this.syncShellEmptyClass();
    if (!this.hasPlayableContent || this.switcherOpen) {
      this.render();
    }
  }

  public applyBrowseOpenPathResult(path: string, cancelled: boolean): void {
    if (cancelled || !path.trim()) return;
    const chosen = path.trim();
    this.loadError = '';
    this.workspaceNotice = '';
    this.manualDraftText = chosen;
    this.deps.onLoadPath(chosen, this.activeWorkspacePath || undefined);
  }

  public applyBrowseOpenFolderResult(
    folderPath: string,
    cancelled: boolean,
    _hasDraftJson: boolean,
    _draftPath: string,
  ): void {
    if (cancelled || !folderPath.trim()) return;
    const dir = folderPath.trim();
    this.activeWorkspacePath = dir;
    this.loadError = '';
    this.workspaceNotice = '';
    // Delegate directly to server `load`: opens `<dir>/draft.json` if valid,
    // or opens an in-memory empty workspace draft (preserving any invalid draft.json untouched).
    this.deps.onLoadPath(dir, dir);
  }

  public openSwitcher(): void {
    if (!this.hasPlayableContent) return;
    this.switcherOpen = true;
    this.activeWorkspacePath = '';
    this.workspaceNotice = '';
    this.loadError = '';
    this.deps.rootEl.hidden = false;
    this.deps.rootEl.classList.add('is-switcher-overlay');
    this.render();
  }

  public closeSwitcher(): void {
    if (!this.switcherOpen) return;
    this.switcherOpen = false;
    this.deps.rootEl.classList.remove('is-switcher-overlay');
    if (this.hasPlayableContent) {
      this.deps.rootEl.hidden = true;
    }
  }

  public toggleSwitcher(): void {
    if (this.switcherOpen) {
      this.closeSwitcher();
    } else {
      this.openSwitcher();
    }
  }

  public get isSwitcherOpen(): boolean {
    return this.switcherOpen;
  }

  public resetToHome(): void {
    this.activeWorkspacePath = '';
    this.workspaceNotice = '';
    this.loadError = '';
    this.loaded = false;
    this.hasPlayableContent = false;
    this.switcherOpen = false;
    this.deps.rootEl.classList.remove('is-switcher-overlay');
    this.syncShellEmptyClass();
    this.deps.rootEl.addEventListener('click', (e) => {
      if (e.target === this.deps.rootEl && this.switcherOpen) {
        this.closeSwitcher();
      }
    });
    this.render();
  }

  public refreshLocale(): void {
    if (!this.loaded) {
      this.render();
    }
  }

  private syncShellEmptyClass(): void {
    this.deps.appShellEl.classList.toggle('is-empty', !this.hasPlayableContent);
  }

  private recordRecentDraft(draftPath: string): void {
    const next = [draftPath, ...this.recentDrafts.filter((p) => p !== draftPath)].slice(
      0,
      MAX_RECENT_DRAFTS,
    );
    this.recentDrafts = next;
    writeRecentDrafts(next);
  }

  private removeRecentDraft(draftPath: string): void {
    this.recentDrafts = this.recentDrafts.filter((p) => p !== draftPath);
    writeRecentDrafts(this.recentDrafts);
    this.render();
  }

  private createPromptChip(text: string, copy: EmptyStateCopy, prominent = false): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = prominent ? 'es-prompt-chip is-prominent' : 'es-prompt-chip';
    btn.title = copy.clickToCopyTitle;

    const codeEl = document.createElement('span');
    codeEl.className = 'es-prompt-text';
    codeEl.textContent = text;

    const badgeEl = document.createElement('span');
    badgeEl.className = 'es-prompt-copy-badge';
    badgeEl.textContent = 'Copy';

    btn.appendChild(codeEl);
    btn.appendChild(badgeEl);

    let resetTimer: number | null = null;
    btn.addEventListener('click', () => {
      void copyText(text).then((ok) => {
        if (!ok) return;
        badgeEl.textContent = copy.copiedLabel;
        btn.classList.add('is-copied');
        if (resetTimer !== null) window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => {
          badgeEl.textContent = 'Copy';
          btn.classList.remove('is-copied');
          resetTimer = null;
        }, 1400);
      });
    });

    return btn;
  }

  private render(): void {
    const root = this.deps.rootEl;
    const copy = getEmptyCopy(getLocale());
    root.innerHTML = '';

    const card = document.createElement('div');
    card.className = `es-card es-mode-${this.connStatus}`;

    if (this.switcherOpen && this.hasPlayableContent) {
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'es-card-close';
      closeBtn.title = copy.overlayCloseTitle;
      closeBtn.setAttribute('aria-label', copy.overlayCloseTitle);
      closeBtn.textContent = '×';
      closeBtn.addEventListener('click', () => this.closeSwitcher());
      card.appendChild(closeBtn);
    }

    // Header: Brand icon + status pill + title + subtitle
    const header = document.createElement('div');
    header.className = 'es-header';

    const iconWrap = document.createElement('div');
    iconWrap.className = 'es-brand-wrap';
    iconWrap.innerHTML = BRAND_ICON_SVG;

    const statusDot = document.createElement('span');
    statusDot.className = `es-status-ring is-${this.connStatus}`;
    statusDot.setAttribute('aria-hidden', 'true');
    iconWrap.appendChild(statusDot);

    const title = document.createElement('div');
    title.className = 'es-title';

    const subtitle = document.createElement('div');
    subtitle.className = 'es-subtitle';

    header.appendChild(iconWrap);
    header.appendChild(title);
    header.appendChild(subtitle);
    card.appendChild(header);

    const showOfflineCard =
      this.connStatus === 'disconnected' ||
      (this.connStatus === 'connecting' && (this.hasBeenOffline || this.manualConnectExpanded));

    if (this.connStatus === 'connecting' && !showOfflineCard) {
      title.textContent = copy.connectingTitle;
      subtitle.textContent = copy.connectingSubtitle;
      root.appendChild(card);
      return;
    }

    if (showOfflineCard) {
      card.className = 'es-card es-mode-disconnected';
      const isMcp = this.deps.isMcpHost();
      const canRetry = this.deps.hasRetryTarget();
      title.textContent = copy.offlineTitle;
      subtitle.textContent = isMcp ? copy.offlineSubtitleMcp : copy.offlineSubtitleBrowser;

      const actions = document.createElement('div');
      actions.className = 'es-offline-actions';

      if (isMcp) {
        const reconnectBtn = document.createElement('button');
        reconnectBtn.type = 'button';
        reconnectBtn.className = 'es-primary-btn';
        reconnectBtn.textContent = copy.reconnectBtnMcp;
        reconnectBtn.addEventListener('click', () => this.deps.onReconnect());
        actions.appendChild(reconnectBtn);
      } else {
        actions.appendChild(this.createPromptChip(copy.offlinePromptCmd, copy, true));
        if (canRetry) {
          const retryBtn = document.createElement('button');
          retryBtn.type = 'button';
          retryBtn.className = 'es-secondary-btn';
          retryBtn.textContent = copy.retryBtnBrowser;
          retryBtn.addEventListener('click', () => this.deps.onReconnect());
          actions.appendChild(retryBtn);
        }
      }

      card.appendChild(actions);

      if (!isMcp) {
        const manualWrap = document.createElement('div');
        manualWrap.className = 'es-manual-wrap';

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'es-manual-toggle';
        toggleBtn.setAttribute('aria-expanded', String(this.manualConnectExpanded));
        toggleBtn.textContent = `${this.manualConnectExpanded ? '▾' : '▸'} ${copy.manualConnectToggle}`;
        toggleBtn.addEventListener('click', () => {
          this.manualConnectExpanded = !this.manualConnectExpanded;
          this.manualConnectError = '';
          this.render();
          if (this.manualConnectExpanded) {
            root.querySelector<HTMLInputElement>('.es-manual-connect-input')?.focus();
          }
        });
        manualWrap.appendChild(toggleBtn);

        if (this.manualConnectExpanded) {
          const form = document.createElement('form');
          form.className = 'es-manual-form';
          form.autocomplete = 'off';

          const input = document.createElement('input');
          input.type = 'text';
          input.className = 'path-input es-manual-input es-manual-connect-input';
          input.placeholder = copy.manualConnectPlaceholder;
          input.value = this.manualConnectText;
          input.addEventListener('input', () => {
            this.manualConnectText = input.value;
            if (this.manualConnectError) {
              this.manualConnectError = '';
              const errEl = manualWrap.querySelector('.es-manual-error');
              if (errEl) errEl.remove();
            }
          });

          const connectBtn = document.createElement('button');
          connectBtn.type = 'submit';
          connectBtn.className = 'load-btn';
          connectBtn.textContent = copy.connectBtn;

          form.addEventListener('submit', (e) => {
            e.preventDefault();
            const parsed = parseManualConnectInput(input.value);
            if (!parsed) {
              this.manualConnectError = copy.manualConnectInvalid;
              this.render();
              return;
            }
            this.manualConnectError = '';
            this.deps.onManualConnect(parsed.wsUrl, parsed.token);
          });

          form.appendChild(input);
          form.appendChild(connectBtn);
          manualWrap.appendChild(form);

          if (this.manualConnectError) {
            const errEl = document.createElement('div');
            errEl.className = 'es-manual-error';
            errEl.textContent = this.manualConnectError;
            manualWrap.appendChild(errEl);
          }
        }

        card.appendChild(manualWrap);
      }

      root.appendChild(card);
      return;
    }

    // Connected & Empty Workspace (`loaded && duration_ns === 0`) or No Draft Loaded
    const isWorkspaceReady = Boolean(this.activeWorkspacePath) && !this.hasPlayableContent;
    title.textContent = isWorkspaceReady ? copy.workspaceReadyTitle : copy.readyTitle;
    subtitle.textContent = isWorkspaceReady ? copy.workspaceReadySubtitle : copy.readySubtitle;

    if (isWorkspaceReady) {
      const wsBox = document.createElement('div');
      wsBox.className = 'es-workspace-box';

      const wsTop = document.createElement('div');
      wsTop.className = 'es-workspace-top';
      const wsTag = document.createElement('span');
      wsTag.className = 'es-workspace-tag';
      wsTag.textContent = copy.workspaceLabel;
      const wsPath = document.createElement('span');
      wsPath.className = 'es-workspace-path';
      wsPath.textContent = this.activeWorkspacePath;
      wsPath.title = this.activeWorkspacePath;

      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'es-workspace-clear';
      clearBtn.title = copy.workspaceClearTitle;
      clearBtn.setAttribute('aria-label', copy.workspaceClearTitle);
      clearBtn.textContent = '×';
      clearBtn.addEventListener('click', () => {
        this.activeWorkspacePath = '';
        this.workspaceNotice = '';
        this.loadError = '';
        this.loaded = false;
        this.hasPlayableContent = false;
        this.deps.onUnloadWorkspace();
        this.render();
      });

      wsTop.appendChild(wsTag);
      wsTop.appendChild(wsPath);
      wsTop.appendChild(clearBtn);
      wsBox.appendChild(wsTop);

      if (this.workspaceNotice) {
        const wsHint = document.createElement('div');
        wsHint.className = 'es-workspace-hint';
        wsHint.textContent = this.workspaceNotice;
        wsBox.appendChild(wsHint);
      }
      card.appendChild(wsBox);

      const wsActionRow = document.createElement('div');
      wsActionRow.className = 'es-action-row';

      const addMediaBtn = document.createElement('button');
      addMediaBtn.type = 'button';
      addMediaBtn.className = 'es-action-btn is-primary';
      addMediaBtn.textContent = copy.workspaceAddMediaBtn;
      addMediaBtn.addEventListener('click', () => {
        this.loadError = '';
        this.deps.onWorkspaceAddMedia(this.activeWorkspacePath);
      });

      const createBlankBtn = document.createElement('button');
      createBlankBtn.type = 'button';
      createBlankBtn.className = 'es-action-btn';
      createBlankBtn.textContent = copy.workspaceCreateBlankBtn;
      createBlankBtn.addEventListener('click', () => {
        this.loadError = '';
        this.deps.onWorkspaceCreateBlankDraft(this.activeWorkspacePath);
      });

      wsActionRow.appendChild(addMediaBtn);
      wsActionRow.appendChild(createBlankBtn);
      card.appendChild(wsActionRow);
    } else {
      const actionRow = document.createElement('div');
      actionRow.className = 'es-action-row';

      const openFolderBtn = document.createElement('button');
      openFolderBtn.type = 'button';
      openFolderBtn.className = 'es-action-btn';
      openFolderBtn.textContent = copy.openFolderBtn;
      openFolderBtn.addEventListener('click', () => {
        this.loadError = '';
        this.deps.onBrowseOpenFolder(this.recentDrafts[0] || undefined);
      });

      const openDraftBtn = document.createElement('button');
      openDraftBtn.type = 'button';
      openDraftBtn.className = 'es-action-btn is-primary';
      openDraftBtn.textContent = copy.openDraftBtn;
      openDraftBtn.addEventListener('click', () => {
        this.loadError = '';
        this.deps.onBrowseOpenPath(this.recentDrafts[0] || undefined);
      });

      actionRow.appendChild(openDraftBtn);
      actionRow.appendChild(openFolderBtn);
      card.appendChild(actionRow);
    }

    if (this.loadError) {
      const errBox = document.createElement('div');
      errBox.className = 'es-inline-error';
      errBox.textContent = this.loadError;
      card.appendChild(errBox);
    }

    if (!isWorkspaceReady && this.recentDrafts.length > 0) {
      const recentSec = document.createElement('div');
      recentSec.className = 'es-section';

      const heading = document.createElement('div');
      heading.className = 'es-section-heading';
      heading.textContent = copy.recentHeading;
      recentSec.appendChild(heading);

      const list = document.createElement('div');
      list.className = 'es-recent-list';
      for (const draftPath of this.recentDrafts) {
        const { name, parent } = splitPathDisplay(draftPath);
        const row = document.createElement('div');
        row.className = 'es-recent-item';

        const openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'es-recent-open';
        openBtn.title = draftPath;
        openBtn.addEventListener('click', () => {
          if (this.switcherOpen && draftPath === this.lastLoadedDraftPath) {
            this.closeSwitcher();
            return;
          }
          this.deps.onLoadPath(draftPath);
        });

        const nameEl = document.createElement('span');
        nameEl.className = 'es-recent-name';
        nameEl.textContent = name;
        openBtn.appendChild(nameEl);

        if (parent) {
          const pathEl = document.createElement('span');
          pathEl.className = 'es-recent-parent';
          pathEl.textContent = parent;
          openBtn.appendChild(pathEl);
        }

        const rmBtn = document.createElement('button');
        rmBtn.type = 'button';
        rmBtn.className = 'es-recent-remove';
        rmBtn.title = copy.removeRecentTitle;
        rmBtn.setAttribute('aria-label', copy.removeRecentTitle);
        rmBtn.textContent = '×';
        rmBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.removeRecentDraft(draftPath);
        });

        row.appendChild(openBtn);
        row.appendChild(rmBtn);
        list.appendChild(row);
      }

      recentSec.appendChild(list);
      card.appendChild(recentSec);
    }

    // Quick Prompts section
    const promptSec = document.createElement('div');
    promptSec.className = 'es-section';

    const promptHeading = document.createElement('div');
    promptHeading.className = 'es-section-heading';
    promptHeading.textContent = copy.quickPromptsHeading;
    promptSec.appendChild(promptHeading);

    const promptList = document.createElement('div');
    promptList.className = 'es-prompt-list';
    if (this.activeWorkspacePath) {
      promptList.appendChild(
        this.createPromptChip(copy.workspacePromptMedia(this.activeWorkspacePath), copy, true),
      );
      promptList.appendChild(
        this.createPromptChip(copy.workspacePromptCoding(this.activeWorkspacePath), copy),
      );
    } else {
      for (const p of copy.quickPrompts) {
        promptList.appendChild(this.createPromptChip(p, copy));
      }
    }
    promptSec.appendChild(promptList);
    card.appendChild(promptSec);

    root.appendChild(card);
  }
}
