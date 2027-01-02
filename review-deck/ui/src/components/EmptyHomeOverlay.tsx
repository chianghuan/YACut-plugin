import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileJson,
  FilePlus2,
  FolderOpen,
  ImagePlus,
  RefreshCw,
  Terminal,
  X,
} from 'lucide-react';
import type React from 'react';
import { useCallback, useEffect, useState } from 'react';
import type { Locale } from '../i18n';
import { getDeckRuntime } from '../runtime/deck_runtime';
import { selectHasPlayableDraft, useDeckStore } from '../store/deck_store';

interface EmptyHomeCopy {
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
  workspacePromptMedia: (dir: string) => string;
  workspacePromptCoding: (dir: string) => string;
  quickPromptsHeading: string;
  quickPrompts: readonly string[];
  recentHeading: string;
  copyLabel: string;
  copiedLabel: string;
  clickToCopyTitle: string;
  removeRecentTitle: string;
}

function getEmptyHomeCopy(locale: Locale): EmptyHomeCopy {
  if (locale === 'zh-CN') {
    return {
      connectingTitle: '正在连接 YACut 预览服务…',
      connectingSubtitle: '请稍候，正在与本地 preview-server 建立连接。',
      offlineTitle: '未连接到预览服务',
      offlineSubtitleMcp:
        '本地预览服务当前未运行。点击下方按钮重新启动，或在左侧对话框直接用 /yacut 开始剪辑。',
      offlineSubtitleBrowser:
        '当前页面未连接到本地预览服务。请在你的 AI Agent 对话框发送下方指令重新打开预览：',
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
      workspaceReadySubtitle:
        '当前目录还没有可播放片段。把素材放进该目录，或在 AI Agent 对话框发送下方指令即可开始创作：',
      workspaceClearTitle: '关闭当前工作区',
      overlayCloseTitle: '返回当前草稿',
      workspaceAddMediaBtn: '添加素材',
      workspaceCreateBlankBtn: '创建空白草稿',
      workspacePromptMedia: (dir: string) =>
        `/yacut 在工作区 ${dir} 中分析素材、创建草稿并打开预览`,
      workspacePromptCoding: (dir: string) =>
        `/yacut 在工作区 ${dir} 中生成一个纯代码驱动的 Coding Video 并打开预览`,
      quickPromptsHeading: '试试这样对 Agent 说（点击复制）',
      quickPrompts: [
        '/yacut 帮我创建一个工作区目录，构造一个基本的单素材草稿，拉起 yacut 插件。',
        '/yacut 用一段音频生成一个中英双语 Coding Video 并打开预览。',
      ],
      recentHeading: '最近打开',
      copyLabel: '复制',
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
      offlineSubtitleMcp:
        '本機預覽服務目前未執行。點擊下方按鈕重新啟動，或在左側對話框直接以 /yacut 開始剪輯。',
      offlineSubtitleBrowser:
        '目前頁面未連線至本機預覽服務。請在你的 AI Agent 對話框傳送以下指令重新開啟預覽：',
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
      workspaceReadySubtitle:
        '目前目錄還沒有可播放片段。將素材放進此目錄，或在 AI Agent 對話框傳送下方指令即可開始創作：',
      workspaceClearTitle: '關閉目前工作區',
      overlayCloseTitle: '返回目前草稿',
      workspaceAddMediaBtn: '新增素材',
      workspaceCreateBlankBtn: '建立空白草稿',
      workspacePromptMedia: (dir: string) =>
        `/yacut 在工作區 ${dir} 中分析素材、建立草稿並開啟預覽`,
      workspacePromptCoding: (dir: string) =>
        `/yacut 在工作區 ${dir} 中生成一段純程式碼驅動的 Coding Video 並開啟預覽`,
      quickPromptsHeading: '試試這樣對 Agent 說（點擊複製）',
      quickPrompts: [
        '/yacut 幫我建立一個工作區目錄，構造基本的單素材草稿並開啟 yacut 外掛。',
        '/yacut 用一段音訊生成雙語 Coding Video 並開啟預覽。',
      ],
      recentHeading: '最近開啟',
      copyLabel: '複製',
      copiedLabel: '已複製',
      clickToCopyTitle: '點擊複製指令',
      removeRecentTitle: '從最近列表移除',
    };
  }
  return {
    connectingTitle: 'Connecting to YACut Preview Server…',
    connectingSubtitle: 'Establishing a live session with the local preview-server.',
    offlineTitle: 'Preview Server Offline',
    offlineSubtitleMcp:
      'The local preview server is not running. Start it below, or begin editing with /yacut in your Agent session.',
    offlineSubtitleBrowser:
      'This tab is not connected to a local preview server. Ask your AI Agent to reopen the preview:',
    offlinePromptCmd: '/yacut open preview',
    reconnectBtnMcp: 'Start / Reconnect Preview Server',
    retryBtnBrowser: 'Retry Connection',
    manualConnectToggle: 'Have a preview URL? Connect manually',
    manualConnectPlaceholder: 'Paste http://127.0.0.1:<port>/?token=…',
    connectBtn: 'Connect',
    manualConnectInvalid: 'Paste a full preview URL including port and token.',
    readyTitle: 'Ready for Your Draft',
    readySubtitle:
      'Open a workspace folder or draft .json, or use /yacut in your AI Agent session to start editing.',
    openFolderBtn: 'Open Workspace Folder',
    openDraftBtn: 'Open Draft (.json)',
    workspaceLabel: 'Workspace',
    workspaceReadyTitle: 'Workspace Ready',
    workspaceReadySubtitle:
      'No playable clips in this folder yet. Drop media here or send a prompt below to your AI Agent to start:',
    workspaceClearTitle: 'Close workspace',
    overlayCloseTitle: 'Return to current draft',
    workspaceAddMediaBtn: 'Add Media',
    workspaceCreateBlankBtn: 'Create Blank Draft',
    workspacePromptMedia: (dir: string) =>
      `/yacut Inspect media in workspace ${dir}, author draft.json, and open preview`,
    workspacePromptCoding: (dir: string) =>
      `/yacut Generate a procedural Coding Video in workspace ${dir} and open preview`,
    quickPromptsHeading: 'Try asking your Agent (click to copy)',
    quickPrompts: [
      '/yacut Create a workspace directory, build a basic single-clip draft, and open the YACut plugin.',
      '/yacut Generate a procedural Coding Video from an audio file and open preview.',
    ],
    recentHeading: 'Recent Drafts',
    copyLabel: 'Copy',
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
    typeof window !== 'undefined' &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:') &&
    window.location.host &&
    !/\s/.test(text)
  ) {
    const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return { wsUrl: `${wsProto}//${window.location.host}/ws`, token: text };
  }

  return null;
}

function BrandHeroSvg() {
  return (
    <svg
      viewBox="0 0 512 512"
      width="44"
      height="44"
      aria-hidden="true"
      className="block rounded-xl"
    >
      <defs>
        <linearGradient id="yc-eh-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#141D30" />
          <stop offset="100%" stopColor="#05070E" />
        </linearGradient>
        <linearGradient id="yc-eh-l" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="45%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id="yc-eh-r" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDBA74" />
          <stop offset="35%" stopColor="#FF5436" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>
      </defs>
      <rect
        width="512"
        height="512"
        rx="118"
        fill="url(#yc-eh-bg)"
        stroke="#2A364F"
        strokeWidth="10"
      />
      <g transform="translate(0, 12)">
        <rect x="52" y="108" width="68" height="34" rx="9" fill="url(#yc-eh-l)" />
        <rect x="138" y="108" width="78" height="34" rx="9" fill="url(#yc-eh-l)" />
        <path d="M 234 108 L 326 108 L 319 142 L 234 142 Z" fill="url(#yc-eh-l)" />
        <path d="M 52 162 L 315 162 L 283 324 L 52 324 Z" fill="url(#yc-eh-l)" />
        <rect x="52" y="344" width="68" height="34" rx="9" fill="url(#yc-eh-l)" />
        <rect x="138" y="344" width="78" height="34" rx="9" fill="url(#yc-eh-l)" />
        <path d="M 234 344 L 279 344 L 272 378 L 234 378 Z" fill="url(#yc-eh-l)" />
      </g>
      <g transform="translate(0, -16)">
        <path d="M 362 108 L 460 108 L 460 142 L 355 142 Z" fill="url(#yc-eh-r)" />
        <path d="M 351 162 L 460 162 L 460 324 L 319 324 Z" fill="url(#yc-eh-r)" />
        <path d="M 315 344 L 460 344 L 460 378 L 308 378 Z" fill="url(#yc-eh-r)" />
      </g>
    </svg>
  );
}

interface PromptChipProps {
  text: string;
  copyLabel: string;
  copiedLabel: string;
  title: string;
  prominent?: boolean;
}

function PromptChip({ text, copyLabel, copiedLabel, title, prominent = false }: PromptChipProps) {
  const [copied, setCopied] = useState(false);

  const handleClick = useCallback(() => {
    void copyText(text).then((ok) => {
      if (!ok) return;
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    });
  }, [text]);

  return (
    <button
      type="button"
      title={title}
      onClick={handleClick}
      className={[
        'group flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors',
        prominent
          ? 'border-accent/45 bg-accent/10 hover:border-accent hover:bg-accent/15'
          : 'border-border-secondary bg-bg-tertiary/70 hover:border-border-primary hover:bg-bg-tertiary',
      ].join(' ')}
    >
      <span className="flex min-w-0 items-center gap-2">
        <Terminal className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
        <span className="break-all font-mono text-[12px] leading-snug text-text-primary">
          {text}
        </span>
      </span>
      <span
        className={[
          'inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium transition-colors',
          copied
            ? 'bg-success/20 text-success'
            : 'bg-bg-secondary text-text-secondary group-hover:text-text-primary',
        ].join(' ')}
      >
        {copied ? (
          <Check className="h-3 w-3" aria-hidden="true" />
        ) : (
          <Copy className="h-3 w-3" aria-hidden="true" />
        )}
        <span>{copied ? copiedLabel : copyLabel}</span>
      </span>
    </button>
  );
}

export function EmptyHomeOverlay() {
  const hasPlayableDraft = useDeckStore(selectHasPlayableDraft);
  const switcherOpen = useDeckStore((s) => s.switcherOpen);
  const setSwitcherOpen = useDeckStore((s) => s.setSwitcherOpen);
  const connectionStatus = useDeckStore((s) => s.connectionStatus);
  const hasBeenOffline = useDeckStore((s) => s.hasBeenOffline);
  const isMcpHost = useDeckStore((s) => s.isMcpHost);
  const hasRetryTarget = useDeckStore((s) => s.hasRetryTarget);
  const activeWorkspacePath = useDeckStore((s) => s.activeWorkspacePath);
  const workspaceNotice = useDeckStore((s) => s.workspaceNotice);
  const loadError = useDeckStore((s) => s.loadError);
  const setLoadError = useDeckStore((s) => s.setLoadError);
  const recentDrafts = useDeckStore((s) => s.recentDrafts);
  const removeRecentDraft = useDeckStore((s) => s.removeRecentDraft);
  const lastLoadedDraftPath = useDeckStore((s) => s.lastLoadedDraftPath);
  const locale = useDeckStore((s) => s.locale);

  const [manualConnectExpanded, setManualConnectExpanded] = useState(true);
  const [manualConnectText, setManualConnectText] = useState('');
  const [manualConnectError, setManualConnectError] = useState('');

  const isSwitcherModal = switcherOpen && hasPlayableDraft;
  const visible = !hasPlayableDraft || switcherOpen;

  // Close switcher overlay on Esc
  useEffect(() => {
    if (!isSwitcherModal) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setSwitcherOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSwitcherModal, setSwitcherOpen]);

  if (!visible) return null;

  const copy = getEmptyHomeCopy(locale);
  const runtime = getDeckRuntime();

  const showOfflineCard =
    connectionStatus === 'disconnected' || (connectionStatus === 'connecting' && hasBeenOffline);

  const showInitialConnecting = connectionStatus === 'connecting' && !showOfflineCard;
  const isWorkspaceReady =
    connectionStatus === 'connected' && Boolean(activeWorkspacePath) && !hasPlayableDraft;

  const title = showInitialConnecting
    ? copy.connectingTitle
    : showOfflineCard
      ? copy.offlineTitle
      : isWorkspaceReady
        ? copy.workspaceReadyTitle
        : copy.readyTitle;

  const subtitle = showInitialConnecting
    ? copy.connectingSubtitle
    : showOfflineCard
      ? isMcpHost
        ? copy.offlineSubtitleMcp
        : copy.offlineSubtitleBrowser
      : isWorkspaceReady
        ? copy.workspaceReadySubtitle
        : copy.readySubtitle;

  const statusRingClass =
    connectionStatus === 'connected'
      ? 'bg-success'
      : connectionStatus === 'connecting'
        ? 'bg-warning animate-pulse'
        : 'bg-danger-text';

  const handleManualConnectSubmit = (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const parsed = parseManualConnectInput(manualConnectText);
    if (!parsed) {
      setManualConnectError(copy.manualConnectInvalid);
      return;
    }
    setManualConnectError('');
    runtime.manualConnect(parsed.wsUrl, parsed.token);
  };

  return (
    <div
      id="empty-state"
      className="absolute inset-0 z-25 flex cursor-default select-none flex-col items-center justify-start overflow-y-auto bg-transparent px-5 pb-8 pt-[clamp(32px,8vh,84px)]"
    >
      {isSwitcherModal && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={copy.overlayCloseTitle}
          onClick={() => setSwitcherOpen(false)}
          className="absolute inset-0 z-0 cursor-default bg-[#0f121a]/45 backdrop-blur-xs"
        />
      )}
      <div className="relative z-10 flex w-full max-w-[520px] flex-col gap-5 rounded-2xl border border-border-primary bg-bg-secondary/95 p-6 shadow-2xl">
        {isSwitcherModal && (
          <button
            type="button"
            title={copy.overlayCloseTitle}
            aria-label={copy.overlayCloseTitle}
            onClick={() => setSwitcherOpen(false)}
            className="absolute right-3.5 top-3.5 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-bg-tertiary hover:text-text-primary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        {/* Header */}
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-3">
            <BrandHeroSvg />
            <span
              aria-hidden="true"
              className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-bg-secondary ${statusRingClass}`}
            />
          </div>
          <h2 className="m-0 text-[16px] font-semibold tracking-tight text-text-primary">
            {title}
          </h2>
          <p className="mt-1.5 max-w-[420px] text-[12.5px] leading-relaxed text-text-secondary">
            {subtitle}
          </p>
        </div>

        {/* Offline state */}
        {showOfflineCard && (
          <div className="flex flex-col gap-3">
            {isMcpHost ? (
              <button
                type="button"
                onClick={() => runtime.reconnect()}
                className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-accent px-4 text-[13px] font-semibold text-white transition-all hover:brightness-110"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>{copy.reconnectBtnMcp}</span>
              </button>
            ) : (
              <>
                <PromptChip
                  text={copy.offlinePromptCmd}
                  copyLabel={copy.copyLabel}
                  copiedLabel={copy.copiedLabel}
                  title={copy.clickToCopyTitle}
                  prominent
                />

                {hasRetryTarget && (
                  <button
                    type="button"
                    onClick={() => runtime.reconnect()}
                    className="inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border-primary bg-bg-tertiary px-3 text-[12.5px] font-medium text-text-primary transition-colors hover:border-accent/60"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.retryBtnBrowser}</span>
                  </button>
                )}

                <div className="flex flex-col gap-2 border-t border-border-secondary pt-3">
                  <button
                    type="button"
                    aria-expanded={manualConnectExpanded}
                    onClick={() => {
                      setManualConnectExpanded((prev) => !prev);
                      setManualConnectError('');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 self-start text-[12px] font-medium text-text-secondary transition-colors hover:text-text-primary"
                  >
                    {manualConnectExpanded ? (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{copy.manualConnectToggle}</span>
                  </button>

                  {manualConnectExpanded && (
                    <form
                      onSubmit={handleManualConnectSubmit}
                      autoComplete="off"
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={manualConnectText}
                        onChange={(e) => {
                          setManualConnectText(e.target.value);
                          if (manualConnectError) setManualConnectError('');
                        }}
                        placeholder={copy.manualConnectPlaceholder}
                        className="h-8 min-w-0 flex-1 rounded-lg border border-border-primary bg-bg-primary px-2.5 font-mono text-[12px] text-text-primary placeholder:text-text-tertiary focus:border-accent focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="h-8 shrink-0 cursor-pointer rounded-lg bg-accent px-3.5 text-[12px] font-semibold text-white transition-all hover:brightness-110"
                      >
                        {copy.connectBtn}
                      </button>
                    </form>
                  )}

                  {manualConnectError && (
                    <div className="flex items-center gap-1.5 rounded-lg border border-danger-border bg-danger-bg px-2.5 py-1.5 text-[12px] text-danger-text">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{manualConnectError}</span>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* Connected: Workspace Ready or Ready Home */}
        {!showInitialConnecting && !showOfflineCard && (
          <>
            {isWorkspaceReady ? (
              <div className="flex flex-col gap-3">
                {/* Workspace Pill */}
                <div className="flex flex-col gap-1.5 rounded-xl border border-border-primary bg-bg-tertiary/70 px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 rounded bg-accent/15 px-1.5 py-0.5 text-[11px] font-semibold text-accent">
                      {copy.workspaceLabel}
                    </span>
                    <span
                      title={activeWorkspacePath}
                      className="min-w-0 flex-1 truncate font-mono text-[12px] text-text-primary"
                    >
                      {activeWorkspacePath}
                    </span>
                    <button
                      type="button"
                      title={copy.workspaceClearTitle}
                      aria-label={copy.workspaceClearTitle}
                      onClick={() => runtime.unloadWorkspace()}
                      className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-text-secondary transition-colors hover:bg-bg-secondary hover:text-text-primary"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  {workspaceNotice && (
                    <div className="text-[11.5px] text-text-secondary">{workspaceNotice}</div>
                  )}
                </div>

                {/* 2 Action Buttons directly underneath */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => runtime.workspaceAddMedia(activeWorkspacePath)}
                    className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-accent px-3 text-[12.5px] font-semibold text-white transition-all hover:brightness-110"
                  >
                    <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{copy.workspaceAddMediaBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runtime.workspaceCreateBlankDraft(activeWorkspacePath)}
                    className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border-primary bg-bg-tertiary px-3 text-[12.5px] font-medium text-text-primary transition-colors hover:border-accent/60"
                  >
                    <FilePlus2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{copy.workspaceCreateBlankBtn}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setLoadError('');
                    runtime.browseOpenPath(recentDrafts[0] || undefined);
                  }}
                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-accent px-3 text-[12.5px] font-semibold text-white transition-all hover:brightness-110"
                >
                  <FileJson className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{copy.openDraftBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoadError('');
                    runtime.browseOpenFolder(recentDrafts[0] || undefined);
                  }}
                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border-primary bg-bg-tertiary px-3 text-[12.5px] font-medium text-text-primary transition-colors hover:border-accent/60"
                >
                  <FolderOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{copy.openFolderBtn}</span>
                </button>
              </div>
            )}

            {/* Inline red validation error box */}
            {loadError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-bg px-3 py-2 text-[12px] leading-snug text-danger-text"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="break-words">{loadError}</span>
              </div>
            )}

            {/* Recent Drafts (hidden in Workspace Ready mode) */}
            {!isWorkspaceReady && recentDrafts.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-text-tertiary">
                  {copy.recentHeading}
                </div>
                <div className="flex flex-col gap-1">
                  {recentDrafts.map((draftPath) => {
                    const { name, parent } = splitPathDisplay(draftPath);
                    return (
                      <div
                        key={draftPath}
                        className="group flex items-center gap-1 rounded-lg border border-border-secondary bg-bg-tertiary/60 transition-colors hover:border-border-primary hover:bg-bg-tertiary"
                      >
                        <button
                          type="button"
                          title={draftPath}
                          onClick={() => {
                            if (isSwitcherModal && draftPath === lastLoadedDraftPath) {
                              setSwitcherOpen(false);
                              return;
                            }
                            runtime.loadDraft(draftPath);
                          }}
                          className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-left"
                        >
                          <span className="truncate text-[12.5px] font-medium text-text-primary">
                            {name}
                          </span>
                          {parent && (
                            <span className="truncate font-mono text-[11px] text-text-tertiary">
                              {parent}
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          title={copy.removeRecentTitle}
                          aria-label={copy.removeRecentTitle}
                          onClick={(e) => {
                            e.stopPropagation();
                            removeRecentDraft(draftPath);
                          }}
                          className="mr-1.5 inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-text-tertiary opacity-60 transition-all hover:bg-bg-secondary hover:text-text-primary group-hover:opacity-100"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quick / Workspace Prompts */}
            <div className="flex flex-col gap-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-text-tertiary">
                {copy.quickPromptsHeading}
              </div>
              <div className="flex flex-col gap-1.5">
                {isWorkspaceReady ? (
                  <>
                    <PromptChip
                      text={copy.workspacePromptMedia(activeWorkspacePath)}
                      copyLabel={copy.copyLabel}
                      copiedLabel={copy.copiedLabel}
                      title={copy.clickToCopyTitle}
                      prominent
                    />
                    <PromptChip
                      text={copy.workspacePromptCoding(activeWorkspacePath)}
                      copyLabel={copy.copyLabel}
                      copiedLabel={copy.copiedLabel}
                      title={copy.clickToCopyTitle}
                    />
                  </>
                ) : (
                  copy.quickPrompts.map((prompt) => (
                    <PromptChip
                      key={prompt}
                      text={prompt}
                      copyLabel={copy.copyLabel}
                      copiedLabel={copy.copiedLabel}
                      title={copy.clickToCopyTitle}
                    />
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
