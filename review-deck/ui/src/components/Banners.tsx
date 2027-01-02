import { AlertCircle, AlertTriangle, Clock, Loader2, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { msg } from '../i18n';
import { getCanvasOverlayToolsCopy } from '../i18n/canvas_tools_i18n';
import { type AgentStatusMode, selectHasPlayableDraft, useDeckStore } from '../store/deck_store';

const SOFT_STALE_MS = 2 * 60 * 1000;
const HARD_DISMISS_MS = 15 * 60 * 1000;
const TOAST_AUTO_DISMISS_MS = 3200;

function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function Banners() {
  const hasPlayableDraft = useDeckStore(selectHasPlayableDraft);
  const errorBanner = useDeckStore((s) => s.errorBanner);
  const setErrorBanner = useDeckStore((s) => s.setErrorBanner);
  const reloadError = useDeckStore((s) => s.reloadError);
  const setReloadError = useDeckStore((s) => s.setReloadError);
  const agentStatus = useDeckStore((s) => s.agentStatus);
  const resetAgentStatus = useDeckStore((s) => s.resetAgentStatus);
  const toast = useDeckStore((s) => s.toast);
  const clearToast = useDeckStore((s) => s.clearToast);
  const locale = useDeckStore((s) => s.locale);

  const [nowMs, setNowMs] = useState(() => Date.now());

  // 1-second tick for agent status elapsed timer & auto-dismiss
  useEffect(() => {
    if (agentStatus.mode === 'idle') return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      const now = Date.now();
      if (now - agentStatus.startedAt >= HARD_DISMISS_MS) {
        resetAgentStatus();
      } else {
        setNowMs(now);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [agentStatus.mode, agentStatus.startedAt, resetAgentStatus]);

  // Auto-dismiss toast banner
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => {
      clearToast();
    }, TOAST_AUTO_DISMISS_MS);
    return () => window.clearTimeout(id);
  }, [toast, clearToast]);

  const m = msg();
  const overlayCopy = getCanvasOverlayToolsCopy(locale);

  const trimmedError = errorBanner?.trim() ?? '';
  const cleanError =
    hasPlayableDraft && trimmedError && trimmedError !== 'No draft loaded' ? trimmedError : null;

  const cleanReloadError = reloadError?.trim() ? reloadError.trim() : null;

  const showAgentBar = agentStatus.mode !== 'idle';
  const elapsedMs = showAgentBar ? Math.max(0, nowMs - agentStatus.startedAt) : 0;
  const agentDisplayMode: AgentStatusMode =
    showAgentBar && elapsedMs >= SOFT_STALE_MS ? 'stale' : agentStatus.mode;

  const agentClock = formatElapsed(elapsedMs);
  const agentText = !showAgentBar
    ? ''
    : agentDisplayMode === 'stale'
      ? m.statusStale(agentClock)
      : agentDisplayMode === 'awaiting'
        ? m.statusAwaiting
        : agentStatus.noteCount > 0
          ? m.statusEditingCount(agentStatus.noteCount, agentClock)
          : m.statusEditingGeneric(agentClock);

  const hasTopStrip = Boolean(cleanError || cleanReloadError);

  return (
    <>
      {hasTopStrip && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex flex-col">
          {cleanError && (
            <div
              id="error-banner"
              role="alert"
              className="pointer-events-auto flex items-center justify-between gap-2 border-b border-danger-border bg-danger-bg px-3 py-1.5 text-[12px] font-medium text-danger-text backdrop-blur-xs"
            >
              <div className="flex min-w-0 items-center gap-2">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span id="error-text" title={cleanError} className="truncate">
                  {cleanError}
                </span>
              </div>
              <button
                id="error-dismiss"
                type="button"
                aria-label={m.close}
                title={m.close}
                onClick={() => setErrorBanner(null)}
                className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-danger-text/80 transition-colors hover:bg-danger-border/30 hover:text-danger-text"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {cleanReloadError && (
            <div
              id="reload-error-banner"
              role="alert"
              className="pointer-events-auto flex items-center justify-between gap-2 border-b border-warn-border bg-warn-bg px-3 py-1.5 text-[12px] font-medium text-warn-text backdrop-blur-xs"
            >
              <div className="flex min-w-0 items-center gap-2">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span
                  id="reload-error-badge"
                  className="shrink-0 rounded bg-warn-badge-bg px-1.5 py-0.5 text-[11px] font-semibold text-warn-text"
                >
                  {overlayCopy.reloadErrorBadge}
                </span>
                <span id="reload-error-text" title={cleanReloadError} className="truncate">
                  {cleanReloadError}
                </span>
              </div>
              <button
                id="reload-error-dismiss"
                type="button"
                aria-label={overlayCopy.reloadErrorDismiss}
                title={overlayCopy.reloadErrorDismiss}
                onClick={() => setReloadError(null)}
                className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-warn-text/80 transition-colors hover:bg-warn-badge-bg hover:text-warn-text"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {showAgentBar && (
        <div
          id="agent-status-bar"
          data-mode={agentDisplayMode}
          role="status"
          aria-live="polite"
          className={[
            'absolute left-1/2 z-30 flex max-w-[min(560px,calc(100%-24px))] -translate-x-1/2 items-center gap-2 rounded-full border px-3 py-1 text-[12px] font-medium shadow-lg backdrop-blur-md transition-all',
            hasTopStrip ? 'top-11' : 'top-3',
            agentDisplayMode === 'stale'
              ? 'border-warn-border bg-warn-bg text-warn-text'
              : 'border-accent/40 bg-bg-secondary/95 text-text-primary',
          ].join(' ')}
        >
          <span
            id="agent-status-indicator"
            className="inline-flex shrink-0 items-center"
            aria-hidden="true"
          >
            {agentDisplayMode === 'editing' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
            ) : agentDisplayMode === 'stale' ? (
              <Clock className="h-3.5 w-3.5 text-warn-text" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-accent" />
            )}
          </span>
          <span id="agent-status-text" className="truncate">
            {agentText}
          </span>
          <button
            id="agent-status-dismiss"
            type="button"
            aria-label={m.close}
            title={m.close}
            onClick={resetAgentStatus}
            className="inline-flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full opacity-75 transition-opacity hover:opacity-100"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      )}

      {toast && (
        <div
          id="toast-banner"
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute bottom-4 left-1/2 z-40 max-w-[min(520px,calc(100%-24px))] -translate-x-1/2 truncate rounded-full border border-border-primary bg-bg-secondary/95 px-3.5 py-1.5 text-[12px] font-medium text-text-primary shadow-xl backdrop-blur-md"
        >
          {toast.message}
        </div>
      )}
    </>
  );
}
