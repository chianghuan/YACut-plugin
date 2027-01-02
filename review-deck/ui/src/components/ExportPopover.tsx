import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  FolderOpen,
  RotateCcw,
  Square,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  CODEC_CONTAINERS,
  CODEC_OPTIONS,
  CONTAINER_DEFAULT_CODEC,
  copyTextToClipboard,
  type ExportStartPayload,
  FORMAT_OPTIONS,
  formatElapsedMs,
  PRESETS,
  type PresetOption,
  replaceExtension,
} from '../export_catalog';
import { msg } from '../i18n';
import { getPresetDisplayName } from '../i18n/preset_labels';
import { getDeckRuntime } from '../runtime/deck_runtime';
import { selectHasPlayableDraft, useDeckStore } from '../store/deck_store';

function formatNowClock(): string {
  const now = new Date();
  return [now.getHours(), now.getMinutes(), now.getSeconds()]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}

export function ExportPopover() {
  const open = useDeckStore((s) => s.exportPopoverOpen);
  const setOpen = useDeckStore((s) => s.setExportPopoverOpen);
  const status = useDeckStore((s) => s.exportStatus);
  const capabilities = useDeckStore((s) => s.exportCapabilities);
  const browseSavePathResult = useDeckStore((s) => s.browseSavePathResult);
  const hasPlayableDraft = useDeckStore(selectHasPlayableDraft);
  const locale = useDeckStore((s) => s.locale);

  const [selectedPreset, setSelectedPreset] = useState('youtube_1080p_sdr');
  const [outputPath, setOutputPath] = useState('');
  const [resolution, setResolution] = useState('');
  const [fps, setFps] = useState('');
  const [codec, setCodec] = useState('');
  const [quality, setQuality] = useState('');
  const [format, setFormat] = useState('');
  const [subtitleMode, setSubtitleMode] = useState('');
  const [subtitleSidecar, setSubtitleSidecar] = useState('');
  const [showMore, setShowMore] = useState(false);
  const [browsing, setBrowsing] = useState(false);
  const [completedClock, setCompletedClock] = useState('');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const popoverRef = useRef<HTMLDivElement | null>(null);
  const prevStatusStateRef = useRef(status.state);
  const lastBrowseSeqRef = useRef(browseSavePathResult?.seq ?? 0);
  const copyTimerRef = useRef<number | null>(null);

  // Track completion timestamp when export transitions to completed
  useEffect(() => {
    const prev = prevStatusStateRef.current;
    prevStatusStateRef.current = status.state;
    if (status.state === 'running') {
      setCompletedClock('');
    } else if (status.state === 'completed' && prev !== 'completed') {
      setCompletedClock(formatNowClock());
    }
  }, [status.state]);

  // Apply browse save path result from native dialog
  useEffect(() => {
    if (!browseSavePathResult || browseSavePathResult.seq === lastBrowseSeqRef.current) {
      return;
    }
    lastBrowseSeqRef.current = browseSavePathResult.seq;
    setBrowsing(false);
    if (!browseSavePathResult.cancelled && browseSavePathResult.path) {
      setOutputPath(browseSavePathResult.path);
    }
  }, [browseSavePathResult]);

  // Close on Escape or outside pointerdown
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (ev: PointerEvent) => {
      const target = ev.target as HTMLElement | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (target.closest('#export-btn, [data-export-trigger]')) return;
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

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  if (!open || !hasPlayableDraft) {
    return null;
  }

  const m = msg();
  const isRunning = status.state === 'running';
  const currentPreset: PresetOption = PRESETS.find((p) => p.id === selectedPreset) ?? PRESETS[0];

  const effectiveCodec =
    format === 'm4a' || format === 'wav' ? '' : codec || currentPreset.defaultCodec;
  const effectiveFormat = format || currentPreset.ext;
  const isAudioOnly = !effectiveCodec;

  const isFormatCompatible = (fmt: string): boolean => {
    if (!effectiveCodec) {
      return fmt === 'm4a' || fmt === 'wav';
    }
    if (fmt === 'm4a' || fmt === 'wav') return true;
    const allowed = CODEC_CONTAINERS[effectiveCodec];
    return !allowed || allowed.includes(fmt);
  };

  const hasOverrides = Boolean(
    resolution || fps || codec || quality || format || subtitleMode || subtitleSidecar,
  );

  const handleSelectPreset = (preset: PresetOption) => {
    setSelectedPreset(preset.id);
    setCodec('');
    setFormat('');
    setOutputPath((prev) => (prev ? replaceExtension(prev, preset.ext) : prev));
  };

  const handleResetOverrides = () => {
    setResolution('');
    setFps('');
    setCodec('');
    setQuality('');
    setFormat('');
    setSubtitleMode('');
    setSubtitleSidecar('');
    setOutputPath((prev) => (prev ? replaceExtension(prev, currentPreset.ext) : prev));
  };

  const handleCodecChange = (nextCodec: string) => {
    setCodec(nextCodec);
    const nextEffCodec =
      format === 'm4a' || format === 'wav' ? '' : nextCodec || currentPreset.defaultCodec;
    const allowed = nextEffCodec ? CODEC_CONTAINERS[nextEffCodec] : undefined;
    let nextFmt = format;
    const curEffFmt = format || currentPreset.ext;
    if (allowed && !allowed.includes(curEffFmt)) {
      nextFmt = allowed[0] === currentPreset.ext ? '' : allowed[0];
      setFormat(nextFmt);
    }
    const finalEffFmt = nextFmt || currentPreset.ext;
    setOutputPath((prev) => (prev ? replaceExtension(prev, finalEffFmt) : prev));
  };

  const handleFormatChange = (nextFormat: string) => {
    setFormat(nextFormat);
    const nextEffFmt = nextFormat || currentPreset.ext;
    if (nextEffFmt === 'm4a' || nextEffFmt === 'wav') {
      setCodec('');
    } else {
      const curEffCodec = codec || currentPreset.defaultCodec;
      const allowed = curEffCodec ? CODEC_CONTAINERS[curEffCodec] : undefined;
      if (!curEffCodec || (allowed && !allowed.includes(nextEffFmt))) {
        const fallback = CONTAINER_DEFAULT_CODEC[nextEffFmt] ?? 'h264';
        setCodec(fallback === currentPreset.defaultCodec ? '' : fallback);
      }
    }
    setOutputPath((prev) => (prev ? replaceExtension(prev, nextEffFmt) : prev));
  };

  const handleBrowse = () => {
    if (browsing || isRunning) return;
    setBrowsing(true);
    getDeckRuntime().browseSavePath({
      default_path: outputPath.trim() || undefined,
      format: effectiveFormat,
    });
  };

  const handleStartExport = () => {
    const payload: ExportStartPayload = { preset: selectedPreset };
    if (outputPath.trim()) payload.output_path = outputPath.trim();
    if (resolution) payload.resolution = resolution;
    if (fps) payload.fps = Number(fps);
    if (codec) payload.codec = codec;
    if (quality) payload.quality = quality;
    if (format) payload.format = format;
    if (subtitleMode) payload.subtitle_mode = subtitleMode;
    if (subtitleSidecar) payload.subtitle_sidecar = subtitleSidecar;
    getDeckRuntime().startExport(payload);
  };

  const handleCancelExport = () => {
    getDeckRuntime().cancelExport();
  };

  const handleCopyPath = (pathText: string) => {
    if (!pathText) return;
    void copyTextToClipboard(pathText).then((ok) => {
      if (!ok) return;
      setCopiedPath(pathText);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedPath(null);
        copyTimerRef.current = null;
      }, 1500);
    });
  };

  const pct = Math.min(100, Math.max(0, Math.round((status.progress || 0) * 100)));
  const outputPaths: string[] = [];
  if (status.output_path && (status.state === 'running' || status.state === 'completed')) {
    outputPaths.push(status.output_path);
  }
  if (status.state === 'completed' && Array.isArray(status.sidecar_paths)) {
    for (const sp of status.sidecar_paths) {
      if (sp && !outputPaths.includes(sp)) {
        outputPaths.push(sp);
      }
    }
  }

  let statusLabel = '';
  if (status.state === 'running') {
    statusLabel = m.exportRunning(pct);
  } else if (status.state === 'completed') {
    const elapsed = formatElapsedMs(status.elapsed_ms);
    statusLabel =
      completedClock && elapsed ? m.exportDoneDetail(completedClock, elapsed) : m.exportDone;
  } else if (status.state === 'cancelled') {
    statusLabel = m.exportCancelled;
  } else if (status.state === 'failed') {
    statusLabel = m.exportFailed(status.error || 'Unknown error');
  }

  const selectClass =
    'h-7 w-full rounded-md border border-border-primary bg-bg-primary px-2 text-xs text-text-primary outline-none transition-colors focus:border-accent disabled:cursor-default disabled:opacity-45';

  return (
    <div
      id="export-popover"
      ref={popoverRef}
      role="dialog"
      aria-label={m.exportTitle}
      className="absolute right-0 top-[calc(100%+6px)] z-40 flex max-h-[min(82vh,640px)] w-[min(392px,calc(100vw-24px))] flex-col gap-2.5 overflow-y-auto rounded-xl border border-border-primary bg-bg-secondary p-3 text-text-primary shadow-[0_14px_36px_rgba(0,0,0,0.48)]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-text-primary">{m.exportTitle}</span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label={m.close}
          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-bg-tertiary hover:text-text-primary"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Quick Presets */}
      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-medium text-text-secondary">{m.exportPresetsLabel}</span>
        <div className="grid grid-cols-2 gap-1.5">
          {PRESETS.map((p) => {
            const cap = capabilities?.presets?.[p.id];
            const unsupported = cap ? !cap.supported : false;
            const active = selectedPreset === p.id && !unsupported;
            const name = getPresetDisplayName(locale, p.id);
            const spec = unsupported
              ? m.exportUnsupportedTag
              : p.spec(m.srcFps, m.nativeSize, m.audioOnlyTag);

            return (
              <button
                key={p.id}
                type="button"
                disabled={isRunning || unsupported}
                title={unsupported && cap?.reason ? cap.reason : undefined}
                onClick={() => handleSelectPreset(p)}
                className={`flex flex-col items-start gap-0.5 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? 'border-accent bg-accent/14 text-text-primary'
                    : 'border-border-primary bg-bg-primary/60 text-text-primary hover:border-border-primary hover:bg-bg-tertiary'
                } disabled:cursor-default disabled:opacity-40`}
              >
                <span className="w-full truncate text-[11.5px] font-semibold leading-tight">
                  {name}
                </span>
                <span className="w-full truncate text-[10px] leading-tight text-text-secondary">
                  {spec}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Output Path */}
      <div className="flex flex-col gap-1">
        <label htmlFor="export-output-path" className="text-[11px] font-medium text-text-secondary">
          {m.exportOutputPathLabel}
        </label>
        <div className="flex items-center gap-1.5">
          <input
            id="export-output-path"
            type="text"
            value={outputPath}
            disabled={isRunning}
            onChange={(e) => setOutputPath(e.target.value)}
            placeholder={m.exportOutputPathPlaceholder}
            className="h-7 min-w-0 flex-1 rounded-md border border-border-primary bg-bg-primary px-2 font-mono text-[11px] text-text-primary placeholder:text-text-tertiary outline-none transition-colors focus:border-accent disabled:opacity-45"
          />
          <button
            type="button"
            disabled={isRunning || browsing}
            onClick={handleBrowse}
            className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-md border border-border-primary bg-bg-tertiary px-2.5 text-[11px] font-medium text-text-primary transition-colors hover:border-accent disabled:cursor-default disabled:opacity-45"
          >
            <FolderOpen className="h-3.5 w-3.5 text-text-secondary" />
            <span>{m.exportBrowseBtn}</span>
          </button>
        </div>
      </div>

      {/* Frame Rate */}
      <div className="flex flex-col gap-1">
        <label htmlFor="export-fps-select" className="text-[11px] font-medium text-text-secondary">
          {m.exportFpsLabel}
        </label>
        <select
          id="export-fps-select"
          value={fps}
          disabled={isRunning || isAudioOnly}
          onChange={(e) => setFps(e.target.value)}
          className={selectClass}
        >
          <option value="">{m.exportFollowPreset}</option>
          <option value="24">24 fps</option>
          <option value="25">25 fps</option>
          <option value="30">30 fps</option>
          <option value="50">50 fps</option>
          <option value="60">60 fps</option>
          <option value="120">120 fps</option>
        </select>
      </div>

      {/* More Options Toggle & Reset */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <button
          type="button"
          disabled={isRunning}
          onClick={() => setShowMore((prev) => !prev)}
          className="inline-flex cursor-pointer items-center gap-1 text-[11.5px] font-medium text-text-secondary transition-colors hover:text-text-primary disabled:cursor-default disabled:opacity-45"
        >
          {showMore ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
          <span>{m.exportMoreToggle}</span>
        </button>
        <button
          type="button"
          disabled={isRunning || !hasOverrides}
          onClick={handleResetOverrides}
          className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-text-secondary transition-colors hover:bg-bg-tertiary hover:text-text-primary disabled:cursor-default disabled:opacity-35"
        >
          <RotateCcw className="h-3 w-3" />
          <span>{m.exportResetDefaults}</span>
        </button>
      </div>

      {/* Collapsible Advanced Options */}
      {showMore && (
        <div className="flex flex-col gap-2 rounded-lg border border-border-secondary bg-bg-primary/50 p-2.5">
          <div className="text-[10.5px] leading-snug text-text-tertiary">{m.exportMoreHint}</div>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="export-res-select"
                className="text-[11px] font-medium text-text-secondary"
              >
                {m.exportResLabel}
              </label>
              <select
                id="export-res-select"
                value={resolution}
                disabled={isRunning || isAudioOnly}
                onChange={(e) => setResolution(e.target.value)}
                className={selectClass}
              >
                <option value="">{m.exportFollowPreset}</option>
                <option value="match_canvas">{m.exportResMatch}</option>
                <option value="2160p">2160p (4K)</option>
                <option value="1440p">1440p (2K)</option>
                <option value="1080p">1080p</option>
                <option value="720p">720p</option>
                <option value="480p">480p</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="export-codec-select"
                className="text-[11px] font-medium text-text-secondary"
              >
                {m.exportCodecLabel}
              </label>
              <select
                id="export-codec-select"
                value={codec}
                disabled={isRunning || isAudioOnly}
                onChange={(e) => handleCodecChange(e.target.value)}
                className={selectClass}
              >
                <option value="">{m.exportFollowPreset}</option>
                {CODEC_OPTIONS.map((c) => {
                  const cap = capabilities?.codecs?.[c.id];
                  const unsupported = cap ? !cap.supported : false;
                  const baseLabel = `${c.base} (${m[c.alphaKey]})`;
                  const label = unsupported
                    ? `${baseLabel} [${m.exportUnsupportedTag}]`
                    : isAudioOnly
                      ? `${baseLabel} (${m.exportIncompatibleTag})`
                      : baseLabel;
                  return (
                    <option key={c.id} value={c.id} disabled={unsupported || isAudioOnly}>
                      {label}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="export-format-select"
                className="text-[11px] font-medium text-text-secondary"
              >
                {m.exportFormatLabel}
              </label>
              <select
                id="export-format-select"
                value={format}
                disabled={isRunning}
                onChange={(e) => handleFormatChange(e.target.value)}
                className={selectClass}
              >
                <option value="">{m.exportFollowPreset}</option>
                {FORMAT_OPTIONS.map((f) => {
                  const compat = isFormatCompatible(f.id);
                  const label = compat ? f.label : `${f.label} (${m.exportIncompatibleTag})`;
                  return (
                    <option key={f.id} value={f.id} disabled={!compat}>
                      {label}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="export-quality-select"
                className="text-[11px] font-medium text-text-secondary"
              >
                {m.exportQualityLabel}
              </label>
              <select
                id="export-quality-select"
                value={quality}
                disabled={isRunning || isAudioOnly}
                onChange={(e) => setQuality(e.target.value)}
                className={selectClass}
              >
                <option value="">{m.exportFollowPreset}</option>
                <option value="low">{m.exportQualityLow}</option>
                <option value="standard">{m.exportQualityStandard}</option>
                <option value="high">{m.exportQualityHigh}</option>
                <option value="ultra">{m.exportQualityUltra}</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="export-sub-select"
                className="text-[11px] font-medium text-text-secondary"
              >
                {m.exportSubLabel}
              </label>
              <select
                id="export-sub-select"
                value={subtitleMode}
                disabled={isRunning || isAudioOnly}
                onChange={(e) => setSubtitleMode(e.target.value)}
                className={selectClass}
              >
                <option value="">{m.exportFollowPreset}</option>
                <option value="burn_in">{m.exportSubBurnIn}</option>
                <option value="soft_mux">{m.exportSubSoft}</option>
                <option value="none">{m.exportSubNone}</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="export-sidecar-select"
                className="text-[11px] font-medium text-text-secondary"
              >
                {m.exportSidecarLabel}
              </label>
              <select
                id="export-sidecar-select"
                value={subtitleSidecar}
                disabled={isRunning}
                onChange={(e) => setSubtitleSidecar(e.target.value)}
                className={selectClass}
              >
                <option value="">{m.exportFollowPreset}</option>
                <option value="none">{m.exportSidecarNone}</option>
                <option value="srt">SRT (.srt)</option>
                <option value="ass">ASS (.ass)</option>
                <option value="vtt">WebVTT (.vtt)</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Export Status & Progress */}
      {status.state !== 'idle' && (
        <div
          className={`flex flex-col gap-1.5 rounded-lg border px-2.5 py-2 text-[11.5px] ${
            status.state === 'failed'
              ? 'border-danger-border bg-danger-bg text-danger-text'
              : status.state === 'completed'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-text-primary'
                : 'border-border-primary bg-bg-primary/70 text-text-primary'
          }`}
        >
          <div className="flex items-center gap-1.5 font-medium">
            {status.state === 'completed' && (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
            )}
            {status.state === 'failed' && (
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-danger-text" />
            )}
            <span className="min-w-0 break-words">{statusLabel}</span>
          </div>

          {status.state === 'running' && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg-tertiary">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-150 ease-out"
                style={{ width: `${pct}%` }}
              />
            </div>
          )}

          {outputPaths.length > 0 && (
            <div className="flex flex-col gap-1 pt-0.5">
              {outputPaths.map((p) => {
                const isCopied = copiedPath === p;
                return (
                  <div key={p} className="flex items-center gap-1.5">
                    <span
                      title={p}
                      className="min-w-0 flex-1 truncate font-mono text-[10.5px] text-text-secondary"
                    >
                      {p}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyPath(p)}
                      className={`inline-flex h-5 shrink-0 cursor-pointer items-center gap-1 rounded border px-1.5 text-[10px] font-medium transition-colors ${
                        isCopied
                          ? 'border-emerald-500 text-emerald-500'
                          : 'border-border-primary bg-bg-tertiary text-text-primary hover:border-accent'
                      }`}
                    >
                      {isCopied ? (
                        <Check className="h-2.5 w-2.5" />
                      ) : (
                        <Copy className="h-2.5 w-2.5" />
                      )}
                      <span>{isCopied ? m.exportCopied : m.exportCopyPath}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Primary Action */}
      <div className="flex items-center justify-end pt-0.5">
        {isRunning ? (
          <button
            type="button"
            onClick={handleCancelExport}
            className="inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-danger-border bg-danger-bg px-3 text-xs font-semibold text-danger-text transition-colors hover:brightness-110"
          >
            <Square className="h-3 w-3 fill-current" />
            <span>{m.exportCancelBtn}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStartExport}
            className="inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-semibold text-white transition-all hover:brightness-110"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{m.exportStartBtn}</span>
          </button>
        )}
      </div>
    </div>
  );
}
