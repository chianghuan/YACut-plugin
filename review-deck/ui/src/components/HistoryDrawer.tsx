import { History, Loader2, Redo2, RefreshCw, RotateCcw, Undo2, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { Locale } from '../i18n';
import type { HistoryEntry } from '../protocol';
import { getDeckRuntime } from '../runtime/deck_runtime';
import { selectHasPlayableDraft, useDeckStore } from '../store/deck_store';

function getCopy(locale: Locale) {
  if (locale === 'zh-CN') {
    return {
      title: '历史记录',
      undo: '撤销',
      redo: '重做',
      refresh: '刷新',
      close: '关闭',
      loading: '正在加载历史快照…',
      empty: '暂无历史快照记录',
      current: '当前',
      restore: '恢复',
      restoring: '恢复中…',
      triggers: {
        open: '打开草稿',
        update: '热重载更新',
        restore: '恢复快照',
        external: '外部修改备份',
        undo: '撤销',
        redo: '重做',
      } as Record<string, string>,
    };
  }
  if (locale === 'zh-TW') {
    return {
      title: '歷史記錄',
      undo: '復原',
      redo: '重做',
      refresh: '重新整理',
      close: '關閉',
      loading: '正在載入歷史快照…',
      empty: '尚無歷史快照記錄',
      current: '目前',
      restore: '恢復',
      restoring: '恢復中…',
      triggers: {
        open: '開啟草稿',
        update: '熱重載更新',
        restore: '恢復快照',
        external: '外部修改備份',
        undo: '復原',
        redo: '重做',
      } as Record<string, string>,
    };
  }
  return {
    title: 'History',
    undo: 'Undo',
    redo: 'Redo',
    refresh: 'Refresh',
    close: 'Close',
    loading: 'Loading snapshots…',
    empty: 'No snapshots recorded yet',
    current: 'Current',
    restore: 'Restore',
    restoring: 'Restoring…',
    triggers: {
      open: 'Opened draft',
      update: 'Draft updated',
      restore: 'Restored snapshot',
      external: 'External edit backup',
      undo: 'Undo',
      redo: 'Redo',
    } as Record<string, string>,
  };
}

function formatSnapshotTime(ts: string): string {
  if (!ts) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return ts;
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  const hhmmss = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  if (sameDay) return hhmmss;
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function HistoryDrawer() {
  const open = useDeckStore((s) => s.historyDrawerOpen);
  const setOpen = useDeckStore((s) => s.setHistoryDrawerOpen);
  const history = useDeckStore((s) => s.history);
  const hasPlayableDraft = useDeckStore(selectHasPlayableDraft);
  const draftPath = useDeckStore((s) => s.serverState?.draft_path ?? '');
  const locale = useDeckStore((s) => s.locale);

  const drawerRef = useRef<HTMLElement | null>(null);

  // Fetch latest history list whenever drawer opens or active draft changes
  useEffect(() => {
    if (!open || !hasPlayableDraft || !draftPath) return;
    getDeckRuntime().requestHistoryList();
  }, [open, hasPlayableDraft, draftPath]);

  // Close on Escape or outside pointerdown
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (ev: PointerEvent) => {
      const target = ev.target as HTMLElement | null;
      if (!target) return;
      if (drawerRef.current?.contains(target)) return;
      if (target.closest('#history-toggle-btn')) return;
      setOpen(false);
    };

    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, setOpen]);

  if (!open || !hasPlayableDraft) {
    return null;
  }

  const c = getCopy(locale);
  const runtime = getDeckRuntime();
  const reversedEntries: HistoryEntry[] = [...history.entries].reverse();

  return (
    <section
      id="history-drawer"
      ref={drawerRef}
      data-stage-ui="true"
      aria-label={c.title}
      className="absolute left-3 top-2.5 z-28 flex max-h-[340px] w-[min(420px,calc(100%-24px))] cursor-default flex-col overflow-hidden rounded-xl border border-border-primary bg-bg-secondary text-text-primary shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border-secondary px-3 py-2 text-xs font-semibold">
        <div className="flex min-w-0 items-center gap-1.5">
          <History className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
          <span className="truncate text-text-primary">{c.title}</span>
          {history.entries.length > 0 && (
            <span className="rounded-full bg-bg-tertiary px-1.5 py-0.5 font-mono text-[10px] font-medium text-text-secondary">
              {history.entries.length}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            disabled={!history.canUndo || history.restoring || history.loading}
            title={c.undo}
            aria-label={c.undo}
            onClick={() => runtime.historyUndo(1)}
            className={[
              'inline-flex h-6 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors',
              !history.canUndo || history.restoring || history.loading
                ? 'cursor-default border-border-secondary bg-bg-tertiary/40 text-text-tertiary opacity-45'
                : 'cursor-pointer border-border-primary bg-bg-tertiary text-text-primary hover:border-accent/60 hover:text-accent',
            ].join(' ')}
          >
            <Undo2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{c.undo}</span>
          </button>

          <button
            type="button"
            disabled={!history.canRedo || history.restoring || history.loading}
            title={c.redo}
            aria-label={c.redo}
            onClick={() => runtime.historyRedo(1)}
            className={[
              'inline-flex h-6 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors',
              !history.canRedo || history.restoring || history.loading
                ? 'cursor-default border-border-secondary bg-bg-tertiary/40 text-text-tertiary opacity-45'
                : 'cursor-pointer border-border-primary bg-bg-tertiary text-text-primary hover:border-accent/60 hover:text-accent',
            ].join(' ')}
          >
            <Redo2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{c.redo}</span>
          </button>

          <button
            type="button"
            disabled={history.loading || history.restoring}
            title={c.refresh}
            aria-label={c.refresh}
            onClick={() => runtime.requestHistoryList()}
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-bg-tertiary hover:text-text-primary disabled:opacity-45"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${history.loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={c.close}
            title={c.close}
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-bg-tertiary hover:text-text-primary"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Body */}
      {history.error ? (
        <div className="px-3 py-4 text-center text-xs text-danger-text">{history.error}</div>
      ) : history.loading && reversedEntries.length === 0 ? (
        <div className="flex items-center justify-center gap-2 px-3 py-6 text-xs text-text-secondary">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" aria-hidden="true" />
          <span>{c.loading}</span>
        </div>
      ) : reversedEntries.length === 0 ? (
        <div className="px-3 py-6 text-center text-xs text-text-tertiary">{c.empty}</div>
      ) : (
        <ul className="m-0 flex list-none flex-col overflow-y-auto p-0">
          {reversedEntries.map((entry) => {
            const isCurrent = entry.rev === history.cursor;
            const triggerLabel = c.triggers[entry.trigger] || entry.trigger || 'snapshot';
            const summary = entry.note?.trim() || triggerLabel;

            return (
              <li
                key={entry.rev}
                className={[
                  'flex items-center gap-2 border-b border-border-secondary px-3 py-2 text-xs transition-colors last:border-b-0',
                  isCurrent ? 'bg-accent/10' : 'hover:bg-bg-tertiary',
                ].join(' ')}
              >
                <span
                  className={[
                    'inline-flex min-w-[30px] shrink-0 items-center justify-center rounded px-1.5 py-0.5 font-mono text-[10.5px] font-semibold',
                    isCurrent ? 'bg-accent text-white' : 'bg-bg-tertiary text-text-secondary',
                  ].join(' ')}
                >
                  #{entry.rev}
                </span>

                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate font-medium text-text-primary" title={summary}>
                      {summary}
                    </span>
                    {entry.change_level && (
                      <span className="shrink-0 rounded border border-border-primary bg-bg-primary/70 px-1 py-px font-mono text-[9.5px] font-semibold text-text-secondary">
                        {entry.change_level}
                      </span>
                    )}
                    {isCurrent && (
                      <span className="shrink-0 rounded-full bg-accent/18 px-1.5 py-px text-[10px] font-semibold text-accent">
                        {c.current}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[10.5px] text-text-tertiary">
                    <span className="font-mono">{formatSnapshotTime(entry.ts)}</span>
                    {entry.note?.trim() && <span>· {triggerLabel}</span>}
                  </div>
                </div>

                {!isCurrent && (
                  <button
                    type="button"
                    disabled={history.restoring}
                    onClick={() => runtime.historyRestore(entry.rev)}
                    className="inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-md border border-border-primary bg-bg-tertiary px-2 text-[11px] font-medium text-text-primary transition-colors hover:border-accent hover:text-accent disabled:cursor-default disabled:opacity-45"
                  >
                    {history.restoring ? (
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    ) : (
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span>{c.restore}</span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
