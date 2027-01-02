import { Check, Copy, FileJson, Loader2, X } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { copyTextToClipboard } from '../export_catalog';
import { msg } from '../i18n';
import { getDeckRuntime } from '../runtime/deck_runtime';
import { useDeckStore } from '../store/deck_store';

function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const JSON_TOKEN_RE =
  /("(?:\\u[0-9a-fA-F]{4}|\\[^u]|[^\\"])*"|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;

function tokenizeJson(raw: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let keyIdx = 0;

  JSON_TOKEN_RE.lastIndex = 0;
  let match = JSON_TOKEN_RE.exec(raw);
  while (match !== null) {
    const token = match[0];
    const offset = match.index;

    if (offset > lastIndex) {
      nodes.push(raw.slice(lastIndex, offset));
    }

    let cls = 'dj-num';
    if (token.startsWith('"')) {
      const after = raw.slice(offset + token.length).trimStart();
      cls = after.startsWith(':') ? 'dj-key' : 'dj-str';
    } else if (token === 'true' || token === 'false') {
      cls = 'dj-bool';
    } else if (token === 'null') {
      cls = 'dj-null';
    }

    nodes.push(
      <span key={keyIdx++} className={cls}>
        {token}
      </span>,
    );
    lastIndex = offset + token.length;
    match = JSON_TOKEN_RE.exec(raw);
  }

  if (lastIndex < raw.length) {
    nodes.push(raw.slice(lastIndex));
  }
  return nodes;
}

export function DraftViewerModal() {
  const open = useDeckStore((s) => s.draftViewerOpen);
  const setOpen = useDeckStore((s) => s.setDraftViewerOpen);
  const draftJson = useDeckStore((s) => s.draftJson);
  // Subscribe to locale so modal labels refresh on language switch without subscribing to serverState
  useDeckStore((s) => s.locale);

  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  // Request latest draft JSON whenever modal opens
  useEffect(() => {
    if (!open) return;
    getDeckRuntime().requestDraftJson();
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, setOpen]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const highlightedNodes = useMemo(() => {
    if (!draftJson.content) return null;
    return tokenizeJson(draftJson.content);
  }, [draftJson.content]);

  const stats = useMemo(() => {
    if (draftJson.loading || draftJson.error || !draftJson.content) return '';
    const lines = draftJson.content.split('\n').length;
    const bytes = new TextEncoder().encode(draftJson.content).length;
    return `${lines} L · ${formatByteSize(bytes)}`;
  }, [draftJson.loading, draftJson.error, draftJson.content]);

  if (!open) {
    return null;
  }

  const m = msg();

  const handleCopy = () => {
    if (!draftJson.content) return;
    void copyTextToClipboard(draftJson.content).then((ok) => {
      if (!ok) return;
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1500);
    });
  };

  return (
    <div
      id="draft-viewer-modal"
      role="dialog"
      aria-modal="true"
      aria-label={m.draftViewerTitle}
      onPointerDown={(ev) => {
        if (ev.target === ev.currentTarget) {
          setOpen(false);
        }
      }}
      className="fixed inset-0 z-60 flex items-center justify-center bg-black/55 p-5 backdrop-blur-xs"
    >
      <div
        role="document"
        className="flex max-h-[min(82vh,100%)] w-[min(760px,100%)] flex-col overflow-hidden rounded-xl border border-border-primary bg-bg-secondary text-text-primary shadow-[0_18px_48px_rgba(0,0,0,0.55)]"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2.5 border-b border-border-secondary px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <FileJson className="h-4 w-4 shrink-0 text-accent" />
            <span className="whitespace-nowrap text-[13px] font-semibold text-text-primary">
              {m.draftViewerTitle}
            </span>
            <span className="inline-flex h-[18px] shrink-0 items-center rounded-full border border-border-primary bg-bg-tertiary px-1.5 text-[10px] font-semibold text-text-secondary">
              {m.draftReadOnlyTag}
            </span>
            {stats && (
              <span className="whitespace-nowrap font-mono text-[10.5px] text-text-tertiary">
                {stats}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              disabled={!draftJson.content || draftJson.loading}
              onClick={handleCopy}
              className={`inline-flex h-6 cursor-pointer items-center gap-1 rounded-md border px-2.5 text-[11px] font-medium transition-colors disabled:cursor-default disabled:opacity-40 ${
                copied
                  ? 'border-emerald-500 bg-bg-tertiary text-emerald-500'
                  : 'border-border-primary bg-bg-tertiary text-text-primary hover:border-accent'
              }`}
            >
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              <span>{copied ? m.exportCopied : m.draftCopyJson}</span>
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={m.close}
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-bg-tertiary hover:text-text-primary"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* File Path */}
        {draftJson.draftPath && (
          <div
            title={draftJson.draftPath}
            className="shrink-0 select-text truncate border-b border-border-secondary bg-bg-primary px-3.5 py-1.5 font-mono text-[10.5px] text-text-secondary"
          >
            {draftJson.draftPath}
          </div>
        )}

        {/* Body */}
        <div className="min-h-[160px] flex-1 overflow-auto bg-bg-primary" dir="ltr">
          {draftJson.loading ? (
            <div className="flex items-center justify-center gap-2 px-4 py-8 text-xs text-text-secondary">
              <Loader2 className="h-4 w-4 animate-spin text-accent" />
              <span>{m.draftLoading}</span>
            </div>
          ) : draftJson.error ? (
            <div className="px-4 py-8 text-center text-xs text-danger-text">
              {m.draftLoadFailed(draftJson.error)}
            </div>
          ) : (
            <pre className="m-0 cursor-text select-text whitespace-pre px-3.5 py-3 font-mono text-[11.5px] leading-relaxed text-text-primary outline-none [tab-size:2]">
              <code>{highlightedNodes}</code>
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
