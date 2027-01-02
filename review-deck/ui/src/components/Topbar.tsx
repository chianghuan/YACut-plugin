import {
  Braces,
  Download,
  FolderOpen,
  History,
  ImagePlus,
  Loader2,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
import type React from 'react';
import { useCallback, useState } from 'react';
import { type Locale, msg, SUPPORTED_LOCALES } from '../i18n';
import { getDeckRuntime } from '../runtime/deck_runtime';
import { selectHasPlayableDraft, useDeckStore } from '../store/deck_store';

export interface TopbarProps {
  /** Optional slot rendered inside the Export button's relative anchor container. */
  exportPopoverSlot?: React.ReactNode;
}

function basename(filePath: string): string {
  if (!filePath) return '';
  const parts = filePath.split(/[/\\]/);
  return parts[parts.length - 1] || filePath;
}

function BrandLogoSvg() {
  return (
    <svg
      className="block shrink-0 rounded"
      viewBox="0 0 512 512"
      width="18"
      height="18"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="yc-tb-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#141D30" />
          <stop offset="100%" stopColor="#05070E" />
        </linearGradient>
        <linearGradient id="yc-tb-l" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="45%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id="yc-tb-r" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDBA74" />
          <stop offset="35%" stopColor="#FF5436" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>
      </defs>
      <rect
        width="512"
        height="512"
        rx="118"
        fill="url(#yc-tb-bg)"
        stroke="#2A364F"
        strokeWidth="10"
      />
      <g transform="translate(0, 12)">
        <rect x="52" y="108" width="68" height="34" rx="9" fill="url(#yc-tb-l)" />
        <rect x="138" y="108" width="78" height="34" rx="9" fill="url(#yc-tb-l)" />
        <path d="M 234 108 L 326 108 L 319 142 L 234 142 Z" fill="url(#yc-tb-l)" />
        <path d="M 52 162 L 315 162 L 283 324 L 52 324 Z" fill="url(#yc-tb-l)" />
        <rect x="52" y="344" width="68" height="34" rx="9" fill="url(#yc-tb-l)" />
        <rect x="138" y="344" width="78" height="34" rx="9" fill="url(#yc-tb-l)" />
        <path d="M 234 344 L 279 344 L 272 378 L 234 378 Z" fill="url(#yc-tb-l)" />
      </g>
      <g transform="translate(0, -16)">
        <path d="M 362 108 L 460 108 L 460 142 L 355 142 Z" fill="url(#yc-tb-r)" />
        <path d="M 351 162 L 460 162 L 460 324 L 319 324 Z" fill="url(#yc-tb-r)" />
        <path d="M 315 344 L 460 344 L 460 378 L 308 378 Z" fill="url(#yc-tb-r)" />
      </g>
    </svg>
  );
}

export function Topbar({ exportPopoverSlot }: TopbarProps) {
  const hasPlayableDraft = useDeckStore(selectHasPlayableDraft);
  const draftPath = useDeckStore((s) => s.serverState?.draft_path ?? '');
  const connectionStatus = useDeckStore((s) => s.connectionStatus);
  const connectionDetail = useDeckStore((s) => s.connectionDetail);
  const switcherOpen = useDeckStore((s) => s.switcherOpen);
  const toggleSwitcher = useDeckStore((s) => s.toggleSwitcher);
  const notesCount = useDeckStore((s) => s.notes.length);
  const notesDrawerOpen = useDeckStore((s) => s.notesDrawerOpen);
  const toggleNotesDrawer = useDeckStore((s) => s.toggleNotesDrawer);
  const historyDrawerOpen = useDeckStore((s) => s.historyDrawerOpen);
  const toggleHistoryDrawer = useDeckStore((s) => s.toggleHistoryDrawer);
  const exportPopoverOpen = useDeckStore((s) => s.exportPopoverOpen);
  const toggleExportPopover = useDeckStore((s) => s.toggleExportPopover);
  const exportStatus = useDeckStore((s) => s.exportStatus);
  const draftViewerOpen = useDeckStore((s) => s.draftViewerOpen);
  const setDraftViewerOpen = useDeckStore((s) => s.setDraftViewerOpen);
  const locale = useDeckStore((s) => s.locale);
  const setLocale = useDeckStore((s) => s.setLocale);

  const [applying, setApplying] = useState(false);

  const m = msg();
  const isZh = locale === 'zh-CN' || locale === 'zh-TW';
  const switchTitle = isZh ? '切换草稿 / 工作区' : 'Switch Draft / Workspace';
  const importMediaTitle =
    locale === 'zh-CN'
      ? '导入素材到工作区 media/'
      : locale === 'zh-TW'
        ? '匯入素材到工作區 media/'
        : 'Import media to workspace media/';
  const historyTitle =
    locale === 'zh-CN' ? '历史记录' : locale === 'zh-TW' ? '歷史記錄' : 'History';

  const handleImportMedia = useCallback(() => {
    getDeckRuntime().draftAppendMedia('import_only');
  }, []);

  const handleApplyNotes = useCallback(async () => {
    if (applying || !hasPlayableDraft || notesCount === 0) return;
    setApplying(true);
    try {
      await getDeckRuntime().applyNotes();
    } finally {
      setApplying(false);
    }
  }, [applying, hasPlayableDraft, notesCount]);

  const handleOpenDraftViewer = useCallback(() => {
    if (!hasPlayableDraft) return;
    setDraftViewerOpen(!draftViewerOpen);
  }, [draftViewerOpen, hasPlayableDraft, setDraftViewerOpen]);

  const connLabel =
    connectionStatus === 'connected'
      ? m.connLive
      : connectionStatus === 'connecting'
        ? m.connConnecting
        : m.connOffline;

  const connTitle =
    connectionStatus === 'connected'
      ? m.connLiveTitle
      : connectionStatus === 'connecting'
        ? connectionDetail || m.connConnectingTitle
        : connectionDetail || m.connOfflineTitle;

  const connDotClass =
    connectionStatus === 'connected'
      ? 'bg-success'
      : connectionStatus === 'connecting'
        ? 'bg-warning animate-pulse'
        : 'bg-danger-text';

  const isExportRunning = exportStatus.state === 'running';
  const exportPct = Math.round((exportStatus.progress || 0) * 100);
  const exportLabel = isExportRunning ? m.exportBtnProgress(exportPct) : m.exportBtn;

  return (
    <header className="flex h-[38px] shrink-0 select-none items-center justify-between gap-2 border-b border-border-primary bg-bg-secondary px-3">
      {/* Left: Brand, Draft Badge, Folder Switcher, Connection Pill */}
      <div className="flex min-w-0 items-center gap-2">
        <span className="inline-flex shrink-0 items-center gap-1.5">
          <BrandLogoSvg />
          <span className="shrink-0 text-[12px] font-semibold uppercase tracking-[0.03em] text-text-secondary">
            YACut Review Deck
          </span>
        </span>

        <button
          id="draft-badge"
          type="button"
          disabled={!hasPlayableDraft}
          aria-expanded={hasPlayableDraft ? draftViewerOpen : false}
          title={
            hasPlayableDraft && draftPath
              ? `${draftPath} — ${m.draftBadgeClickHint}`
              : m.noDraftTitle
          }
          onClick={handleOpenDraftViewer}
          className={[
            'inline-flex max-w-[300px] items-center gap-1.5 truncate rounded-full border px-2.5 py-0.5 text-[12px] font-medium transition-colors',
            hasPlayableDraft
              ? 'cursor-pointer border-border-primary bg-bg-tertiary text-text-primary hover:border-accent/60 hover:bg-bg-tertiary/80'
              : 'cursor-default border-border-secondary bg-bg-tertiary/70 text-text-tertiary opacity-75',
            draftViewerOpen ? 'border-accent ring-1 ring-accent/40' : '',
          ].join(' ')}
        >
          {hasPlayableDraft && draftPath ? (
            <>
              <Braces className="h-3 w-3 shrink-0 text-accent" aria-hidden="true" />
              <span className="truncate">{basename(draftPath)}</span>
            </>
          ) : (
            <span className="truncate">{m.noDraft}</span>
          )}
        </button>

        {hasPlayableDraft && (
          <>
            <button
              id="switch-draft-btn"
              type="button"
              title={switchTitle}
              aria-label={switchTitle}
              aria-pressed={switcherOpen}
              onClick={toggleSwitcher}
              className={[
                'inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors',
                switcherOpen
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-border-secondary bg-bg-tertiary/80 text-text-secondary hover:border-border-primary hover:bg-bg-tertiary hover:text-text-primary',
              ].join(' ')}
            >
              <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              id="import-media-btn"
              type="button"
              title={importMediaTitle}
              aria-label={importMediaTitle}
              onClick={handleImportMedia}
              className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border-secondary bg-bg-tertiary/80 text-text-secondary transition-colors hover:border-border-primary hover:bg-bg-tertiary hover:text-text-primary"
            >
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              id="history-toggle-btn"
              type="button"
              title={historyTitle}
              aria-label={historyTitle}
              aria-pressed={historyDrawerOpen}
              onClick={toggleHistoryDrawer}
              className={[
                'inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors',
                historyDrawerOpen
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-border-secondary bg-bg-tertiary/80 text-text-secondary hover:border-border-primary hover:bg-bg-tertiary hover:text-text-primary',
              ].join(' ')}
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </>
        )}

        <span
          id="conn-status"
          data-state={connectionStatus}
          title={connTitle}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border-secondary bg-bg-tertiary/70 px-2 py-0.5 text-[11px] font-medium text-text-secondary"
        >
          <span className={`h-1.5 w-1.5 rounded-full ${connDotClass}`} aria-hidden="true" />
          <span id="conn-label">{connLabel}</span>
        </span>
      </div>

      {/* Right: Notes, Apply Now, Export (+ Popover Slot), Locale Select */}
      <div className="flex min-w-0 items-center gap-2">
        <button
          id="notes-toggle-btn"
          type="button"
          disabled={!hasPlayableDraft || notesCount === 0}
          aria-pressed={notesDrawerOpen}
          onClick={toggleNotesDrawer}
          className={[
            'inline-flex h-[26px] shrink-0 items-center gap-1.5 rounded-md border px-2 text-[12px] font-medium transition-colors',
            !hasPlayableDraft || notesCount === 0
              ? 'cursor-default border-border-secondary bg-bg-tertiary/50 text-text-tertiary opacity-50'
              : notesDrawerOpen
                ? 'cursor-pointer border-accent bg-accent/15 text-accent'
                : 'cursor-pointer border-border-primary bg-bg-tertiary text-text-primary hover:border-accent/60',
          ].join(' ')}
        >
          <MessageSquareText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{m.notesCount(notesCount)}</span>
          {notesCount > 0 && (
            <span className="inline-flex min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-4 text-white">
              {notesCount}
            </span>
          )}
        </button>

        <button
          id="apply-now-btn"
          type="button"
          disabled={!hasPlayableDraft || notesCount === 0 || applying}
          title={m.applyNowTitle}
          onClick={() => void handleApplyNotes()}
          className={[
            'inline-flex h-[26px] shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-semibold transition-colors',
            !hasPlayableDraft || notesCount === 0 || applying
              ? 'cursor-default bg-bg-tertiary text-text-tertiary opacity-50'
              : 'cursor-pointer bg-accent text-white hover:brightness-110',
          ].join(' ')}
        >
          {applying ? (
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{applying ? m.applyNowSending : m.applyNow}</span>
        </button>

        <span className="h-4 w-px shrink-0 bg-border-primary" aria-hidden="true" />

        <div className="relative flex items-center">
          <button
            id="export-btn"
            type="button"
            disabled={!hasPlayableDraft}
            aria-expanded={hasPlayableDraft ? exportPopoverOpen : false}
            onClick={toggleExportPopover}
            className={[
              'inline-flex h-[26px] shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-[12px] font-medium transition-colors',
              !hasPlayableDraft
                ? 'cursor-default border-border-secondary bg-bg-tertiary/50 text-text-tertiary opacity-50'
                : exportPopoverOpen || isExportRunning
                  ? 'cursor-pointer border-accent bg-accent/15 text-accent'
                  : 'cursor-pointer border-border-primary bg-bg-tertiary text-text-primary hover:border-accent/60',
            ].join(' ')}
          >
            {isExportRunning ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{exportLabel}</span>
          </button>
          {exportPopoverSlot}
        </div>

        <select
          id="lang-select"
          aria-label={m.langToggleTitle}
          title={m.langToggleTitle}
          value={locale}
          onChange={(e) => setLocale(e.target.value as Locale)}
          className="h-[26px] shrink-0 cursor-pointer rounded-md border border-border-primary bg-bg-tertiary px-1.5 text-[11px] font-medium text-text-primary outline-none transition-colors hover:border-accent/60 focus:border-accent"
        >
          {SUPPORTED_LOCALES.map((loc) => (
            <option key={loc.id} value={loc.id}>
              {loc.label}
            </option>
          ))}
        </select>
      </div>
    </header>
  );
}
