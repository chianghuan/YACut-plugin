import { getLocale, msg } from './i18n';
import { getCanvasToolsCopy } from './i18n/canvas_tools_i18n';
import type {
  TimelineClipItem,
  TimelineMessage,
  TimelineTrackItem,
  TimelineTrackMatte,
} from './protocol';
import type { ReviewStickyNote, TimelineNoteTarget } from './sticky_notes_types';

export interface SidecarSubtitleTrackMeta {
  hasAsset: boolean;
  fileName?: string;
  language?: string;
  startOffsetMs?: number;
}

function basenameFromPath(rawPath: string): string {
  const trimmed = rawPath.trim();
  if (!trimmed) return '';
  const idx = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'));
  return idx >= 0 ? trimmed.slice(idx + 1) : trimmed;
}

export function parseSidecarSubtitleMetaFromDraftJson(
  rawJson: string,
): Map<string, SidecarSubtitleTrackMeta> {
  const out = new Map<string, SidecarSubtitleTrackMeta>();
  if (!rawJson) return out;
  try {
    const doc = JSON.parse(rawJson) as {
      assets?: Record<string, { path?: unknown; language?: unknown } | string>;
      tracks?: Array<Record<string, unknown>>;
    };
    if (!doc || typeof doc !== 'object' || !Array.isArray(doc.tracks)) return out;
    const assets = doc.assets && typeof doc.assets === 'object' ? doc.assets : {};

    for (const trk of doc.tracks) {
      if (!trk || typeof trk !== 'object' || trk.kind !== 'subtitle') continue;
      const trackId = typeof trk.id === 'string' ? trk.id : '';
      if (!trackId) continue;

      const assetId = typeof trk.asset === 'string' ? trk.asset.trim() : '';
      if (!assetId) {
        const hasInlineClips = Array.isArray(trk.clips) && trk.clips.length > 0;
        if (!hasInlineClips) {
          out.set(trackId, { hasAsset: false });
        }
        continue;
      }

      const assetEntry = assets[assetId];
      let assetPath = '';
      let assetLang = '';
      if (typeof assetEntry === 'string') {
        assetPath = assetEntry;
      } else if (assetEntry && typeof assetEntry === 'object') {
        if (typeof assetEntry.path === 'string') assetPath = assetEntry.path;
        if (typeof assetEntry.language === 'string') assetLang = assetEntry.language;
      }

      const fileName = basenameFromPath(assetPath) || assetId;
      const language =
        typeof trk.language === 'string' && trk.language.trim()
          ? trk.language.trim()
          : assetLang.trim() || undefined;
      const offsetMs =
        typeof trk.offset_ms === 'number' && Number.isFinite(trk.offset_ms) ? trk.offset_ms : 0;
      const sourceInMs =
        typeof trk.source_in_ms === 'number' &&
        Number.isFinite(trk.source_in_ms) &&
        trk.source_in_ms >= 0
          ? trk.source_in_ms
          : 0;

      out.set(trackId, {
        hasAsset: true,
        fileName,
        language,
        startOffsetMs: offsetMs - sourceInMs,
      });
    }
  } catch {
    // Ignore malformed draft JSON.
  }
  return out;
}

function formatQuotedTextLabel(rawLabel: string): string {
  const singleLine = rawLabel.replace(/\s*\r?\n\s*/g, ' ').trim();
  if (!singleLine) return rawLabel;
  if (
    (singleLine.startsWith('"') && singleLine.endsWith('"') && singleLine.length >= 2) ||
    (singleLine.startsWith('“') && singleLine.endsWith('”') && singleLine.length >= 2)
  ) {
    return singleLine;
  }
  return `"${singleLine}"`;
}

const RULER_STEPS_MS = [
  50, 100, 200, 500, 1000, 2000, 5000, 10000, 15000, 30000, 60000, 120000, 300000, 600000, 1800000,
];
export const TIMELINE_PAD_X = 8;

export function msToPx(ms: number, pxPerSec: number): number {
  return (ms / 1000) * pxPerSec;
}

export function msToX(ms: number, pxPerSec: number): number {
  return TIMELINE_PAD_X + msToPx(ms, pxPerSec);
}

function pickRulerStepMs(pxPerSec: number): { majorMs: number; subDivs: number } {
  const targetPx = 88;
  for (const ms of RULER_STEPS_MS) {
    if (msToPx(ms, pxPerSec) >= targetPx) {
      const subDivs = ms === 200 || ms === 2000 || ms === 20000 ? 4 : 5;
      return { majorMs: ms, subDivs };
    }
  }
  return { majorMs: 300000, subDivs: 5 };
}

function formatRulerLabel(ms: number, majorMs: number): string {
  const totalSec = ms / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const mm = String(mins).padStart(2, '0');
  if (majorMs < 100) {
    const whole = Math.floor(secs);
    const hundredths = Math.round((secs - whole) * 100);
    return `${mm}:${String(whole).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
  }
  if (majorMs < 1000) {
    const whole = Math.floor(secs);
    const tenths = Math.round((secs - whole) * 10);
    return `${mm}:${String(whole).padStart(2, '0')}.${tenths}`;
  }
  return `${mm}:${String(Math.round(secs)).padStart(2, '0')}`;
}

export function isCompactTrack(track: TimelineTrackItem): boolean {
  if (track.kind !== 'video') return true;
  return (
    track.clips.length > 0 &&
    track.clips.every(
      (c) =>
        c.type === 'text' || c.type === 'adjustment' || c.type === 'effect' || c.type === 'graphic',
    )
  );
}

export function trackKindBadge(track: TimelineTrackItem): { text: string; tone: string } {
  if (track.kind === 'audio') return { text: 'AUD', tone: 'audio' };
  if (track.kind === 'subtitle') return { text: 'SUB', tone: 'subtitle' };
  if (track.kind === 'effect') return { text: 'FX', tone: 'effect' };
  if (track.clips.length > 0 && track.clips.every((c) => c.type === 'text')) {
    return { text: 'TXT', tone: 'text' };
  }
  if (track.clips.length > 0 && track.clips.every((c) => c.type === 'graphic')) {
    return { text: 'GFX', tone: 'graphic' };
  }
  if (
    track.clips.length > 0 &&
    track.clips.every((c) => c.type === 'adjustment' || c.type === 'effect')
  ) {
    return { text: 'FX', tone: 'effect' };
  }
  return { text: 'VID', tone: 'video' };
}

function formatMatteSource(matte: TimelineTrackMatte): string {
  if (matte.from_effect) {
    return matte.port ? `${matte.from_effect}.${matte.port}` : matte.from_effect;
  }
  return matte.track ?? '';
}

function formatMatteTitle(matte: TimelineTrackMatte, source: string): string {
  const mode = matte.mode ?? 'alpha';
  const modePart = matte.invert && !mode.includes('invert') ? `${mode}, inverted` : mode;
  return source ? `Matte (${modePart}) ← ${source}` : `Matte (${modePart})`;
}

export function renderTrackLabels(labelsEl: HTMLElement, tracks: TimelineTrackItem[]): void {
  labelsEl.innerHTML = '';
  const spacer = document.createElement('div');
  spacer.className = 'tl-label-ruler-spacer';
  labelsEl.appendChild(spacer);

  for (const track of tracks) {
    const compact = isCompactTrack(track);
    const row = document.createElement('div');
    row.className = `tl-label-row tl-kind-${track.kind}${compact ? ' is-compact' : ''}${track.guide ? ' is-guide' : ''}`;
    row.dataset.trackId = track.id;
    if (track.guide) {
      row.title = 'Guide / Matte source track';
    }
    const kindInfo = trackKindBadge(track);
    const badge = document.createElement('span');
    badge.className = `tl-label-kind tl-badge-${kindInfo.tone}`;
    badge.textContent = kindInfo.text;
    const name = document.createElement('span');
    name.className = 'tl-label-id';
    const customName = typeof track.name === 'string' ? track.name.trim() : '';
    const displayName = customName || track.id;
    name.textContent = displayName;
    const baseTip = customName ? `${customName} (${track.id})` : track.id;
    name.title = track.guide ? `${baseTip} — Guide / Matte source track` : baseTip;
    row.append(badge, name);

    if (track.matte) {
      const matteSource = formatMatteSource(track.matte);
      const matteIcon = document.createElement('span');
      matteIcon.className = 'tl-label-matte-icon';
      matteIcon.textContent = '◐';
      matteIcon.title = formatMatteTitle(track.matte, matteSource);
      row.appendChild(matteIcon);
    }

    if (track.guide) {
      const guideTag = document.createElement('span');
      guideTag.className = 'tl-label-guide-tag';
      guideTag.textContent = 'GUIDE';
      guideTag.title = 'Guide / Matte source track';
      row.appendChild(guideTag);
    }

    labelsEl.appendChild(row);
  }

  const bottomSpacer = document.createElement('div');
  bottomSpacer.className = 'tl-label-bottom-spacer';
  labelsEl.appendChild(bottomSpacer);
}

export function renderTimelineRulers(params: {
  rulerEl: HTMLElement;
  rulerBottomEl: HTMLElement;
  scrollLeft: number;
  viewWidth: number;
  durationMs: number;
  pxPerSec: number;
  notes: ReviewStickyNote[];
  onHoverNote: (note: ReviewStickyNote | null) => void;
  onClickNote: (note: ReviewStickyNote) => void;
}): void {
  const {
    rulerEl,
    rulerBottomEl,
    scrollLeft,
    viewWidth,
    durationMs,
    pxPerSec,
    notes,
    onHoverNote,
    onClickNote,
  } = params;
  rulerEl.innerHTML = '';
  rulerBottomEl.innerHTML = '';
  const { majorMs, subDivs } = pickRulerStepMs(pxPerSec);
  const stepMs = majorMs / subDivs;

  const viewW = Math.max(200, viewWidth);
  const minVisibleMs = Math.max(0, ((scrollLeft - TIMELINE_PAD_X - 100) / pxPerSec) * 1000);
  const maxVisibleMs = Math.min(
    durationMs,
    ((scrollLeft - TIMELINE_PAD_X + viewW + 100) / pxPerSec) * 1000,
  );
  const firstIdx = Math.max(0, Math.floor(minVisibleMs / stepMs));
  const lastIdx = Math.ceil(maxVisibleMs / stepMs);

  const frag = document.createDocumentFragment();
  const bottomFrag = document.createDocumentFragment();
  for (let i = firstIdx; i <= lastIdx; i += 1) {
    const t = i * stepMs;
    if (t > durationMs + stepMs * 0.5) break;
    const x = msToX(t, pxPerSec);
    const isMajor = i % subDivs === 0;
    const tick = document.createElement('div');
    tick.className = isMajor ? 'tl-tick tl-tick-major' : 'tl-tick tl-tick-minor';
    tick.style.left = `${x.toFixed(1)}px`;
    if (isMajor) {
      const lbl = document.createElement('span');
      lbl.className = 'tl-tick-label';
      lbl.textContent = formatRulerLabel(t, majorMs);
      tick.appendChild(lbl);
    }
    frag.appendChild(tick);

    const bTick = document.createElement('div');
    bTick.className = isMajor ? 'tl-btick tl-btick-major' : 'tl-btick tl-btick-minor';
    bTick.style.left = `${x.toFixed(1)}px`;
    bottomFrag.appendChild(bTick);
  }

  notes.forEach((note, idx) => {
    const ms = note.ptsNs / 1_000_000;
    if (ms < minVisibleMs || ms > maxVisibleMs) return;
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'tl-note-dot';
    dot.dataset.noteId = note.id;
    dot.style.left = `${msToX(ms, pxPerSec).toFixed(1)}px`;
    dot.title = `#${idx + 1} ${note.timecode}: ${note.text}`;
    dot.addEventListener('mouseenter', () => onHoverNote(note));
    dot.addEventListener('mouseleave', () => onHoverNote(null));
    dot.addEventListener('click', (ev) => {
      ev.stopPropagation();
      onClickNote(note);
    });
    frag.appendChild(dot);
  });

  rulerEl.appendChild(frag);
  rulerBottomEl.appendChild(bottomFrag);
}

function createClipEl(
  track: TimelineTrackItem,
  clip: TimelineClipItem,
  pxPerSec: number,
): HTMLElement {
  const leftPx = msToX(clip.start_ms, pxPerSec);
  const widthPx = Math.max(8, msToPx(clip.end_ms - clip.start_ms, pxPerSec));

  const el = document.createElement('div');
  const kindClass =
    track.kind === 'effect' ? 'effect' : track.kind === 'subtitle' ? 'subtitle' : clip.type;
  el.className = `tl-clip tl-clip-${kindClass}`;
  el.style.left = `${leftPx.toFixed(1)}px`;
  el.style.width = `${widthPx.toFixed(1)}px`;
  el.dataset.trackId = track.id;
  el.dataset.clipId = clip.id;
  el.dataset.label = clip.label;
  el.dataset.asset = clip.asset;
  el.dataset.startMs = String(clip.start_ms);
  el.dataset.endMs = String(clip.end_ms);
  el.dataset.sourceInMs = String(clip.source_in_ms);
  el.dataset.speed = String(clip.speed);
  el.dataset.reversed = clip.reversed ? '1' : '0';
  el.dataset.type = kindClass;

  if ((kindClass === 'video' || kindClass === 'image') && clip.asset) {
    const strip = document.createElement('div');
    strip.className = 'tl-thumb-strip';
    el.appendChild(strip);
  }

  const overlay = document.createElement('div');
  overlay.className = 'tl-clip-overlay';

  const isLiteralText = clip.type === 'text' && !clip.asset;
  const displayBase = isLiteralText ? formatQuotedTextLabel(clip.label) : clip.label;

  const title = document.createElement('span');
  title.className = 'tl-clip-label';
  title.textContent = clip.speed !== 1 ? `${displayBase} (${clip.speed}×)` : displayBase;
  title.title = displayBase;
  overlay.appendChild(title);

  const matteSource = track.matte ? formatMatteSource(track.matte) : '';
  if (clip.effects.length > 0 || matteSource) {
    const fxRow = document.createElement('div');
    fxRow.className = 'tl-fx-chips';
    if (track.matte && matteSource) {
      const matteChip = document.createElement('span');
      matteChip.className = 'tl-matte-chip';
      matteChip.textContent = `◐ ${matteSource}`;
      matteChip.dataset.matteMode = track.matte.mode ?? 'alpha';
      if (track.matte.invert) {
        matteChip.dataset.matteInvert = '1';
      }
      if (track.matte.track) {
        matteChip.dataset.matteTrack = track.matte.track;
      }
      if (track.matte.from_effect) {
        matteChip.dataset.matteEffect = track.matte.from_effect;
      }
      if (track.matte.port) {
        matteChip.dataset.mattePort = track.matte.port;
      }
      fxRow.appendChild(matteChip);
    }
    for (const fx of clip.effects) {
      const chip = document.createElement('span');
      chip.className = fx.bypass ? 'tl-fx-chip is-bypass' : 'tl-fx-chip';
      chip.dataset.trackId = track.id;
      chip.dataset.clipId = clip.id;
      chip.dataset.effectId = fx.id;
      chip.dataset.label = fx.label;
      chip.textContent = `✦ ${fx.label}`;
      chip.title = fx.bypass ? msg().bypassedLabel(fx.label) : msg().clickToNoteFx(fx.label);
      fxRow.appendChild(chip);
    }
    overlay.appendChild(fxRow);
  }

  el.appendChild(overlay);
  return el;
}

function createSidecarSubtitleEl(
  track: TimelineTrackItem,
  durationMs: number,
  pxPerSec: number,
  meta?: SidecarSubtitleTrackMeta,
): HTMLElement | null {
  if (durationMs <= 0) return null;
  if (meta && !meta.hasAsset) return null;

  const rawOffset = meta?.startOffsetMs ?? 0;
  const maxStart = Math.max(0, durationMs - 50);
  const startMs = Math.max(0, Math.min(maxStart, rawOffset));
  const endMs = Math.max(startMs + 1, durationMs);

  const leftPx = msToX(startMs, pxPerSec);
  const widthPx = Math.max(8, msToPx(endMs - startMs, pxPerSec));

  const copy = getCanvasToolsCopy(getLocale());
  const filePart = meta?.fileName
    ? `${meta.fileName}${meta.language ? ` [${meta.language}]` : ''}`
    : '';
  const displayLabel = filePart ? `${filePart} · ${copy.sidecarSubLabel}` : copy.sidecarSubLabel;
  const noteTargetLabel = meta?.fileName ? `Sidecar · ${meta.fileName}` : `Sidecar (${track.id})`;

  const el = document.createElement('div');
  el.className = 'tl-clip tl-clip-subtitle-sidecar';
  el.style.left = `${leftPx.toFixed(1)}px`;
  el.style.width = `${widthPx.toFixed(1)}px`;
  el.dataset.trackId = track.id;
  el.dataset.label = noteTargetLabel;
  el.dataset.asset = '';
  el.dataset.startMs = String(startMs);
  el.dataset.endMs = String(endMs);
  el.dataset.sourceInMs = '0';
  el.dataset.speed = '1';
  el.dataset.reversed = '0';
  el.dataset.type = 'subtitle-sidecar';

  const overlay = document.createElement('div');
  overlay.className = 'tl-clip-overlay';

  const tag = document.createElement('span');
  tag.className = 'tl-sidecar-tag';
  tag.textContent = 'SIDECAR';
  overlay.appendChild(tag);

  const title = document.createElement('span');
  title.className = 'tl-clip-label';
  title.textContent = displayLabel;
  title.title = `SIDECAR · ${displayLabel}`;
  overlay.appendChild(title);

  el.appendChild(overlay);
  return el;
}

export function buildTracksDom(
  tracksEl: HTMLElement,
  timeline: TimelineMessage,
  pxPerSec: number,
  sidecarMeta?: ReadonlyMap<string, SidecarSubtitleTrackMeta>,
): void {
  tracksEl.innerHTML = '';
  const frag = document.createDocumentFragment();

  for (const track of timeline.tracks) {
    const compact = isCompactTrack(track);
    const lane = document.createElement('div');
    lane.className = `tl-track-lane tl-kind-${track.kind}${compact ? ' is-compact' : ''}${track.guide ? ' is-guide' : ''}`;
    lane.dataset.trackId = track.id;

    const clipEndById = new Map<string, number>();
    for (const clip of track.clips) {
      clipEndById.set(clip.id, clip.end_ms);
      lane.appendChild(createClipEl(track, clip, pxPerSec));
    }

    if (track.kind === 'subtitle' && track.clips.length === 0) {
      const sidecarEl = createSidecarSubtitleEl(
        track,
        timeline.duration_ms,
        pxPerSec,
        sidecarMeta?.get(track.id),
      );
      if (sidecarEl) {
        lane.appendChild(sidecarEl);
      }
    }

    for (const tr of track.transitions) {
      const seamMs = clipEndById.get(tr.from_clip);
      if (typeof seamMs !== 'number') continue;
      const badge = document.createElement('div');
      badge.className = tr.bypass ? 'tl-transition is-bypass' : 'tl-transition';
      badge.dataset.seamMs = String(seamMs);
      badge.dataset.trackId = track.id;
      badge.dataset.transitionId = tr.id;
      badge.dataset.label = tr.label;
      badge.style.left = `${msToX(seamMs, pxPerSec).toFixed(1)}px`;
      badge.title = msg().clickToNoteTr(tr.label, tr.duration_ms);
      lane.appendChild(badge);
    }

    frag.appendChild(lane);
  }
  tracksEl.appendChild(frag);
}

export function renderTrackNotePins(params: {
  tracksEl: HTMLElement;
  notes: ReviewStickyNote[];
  pxPerSec: number;
  onHoverNote: (note: ReviewStickyNote | null) => void;
  onClickNote: (note: ReviewStickyNote) => void;
}): void {
  const { tracksEl, notes, pxPerSec, onHoverNote, onClickNote } = params;
  for (const el of tracksEl.querySelectorAll('.tl-note-pin')) {
    el.remove();
  }

  notes.forEach((note, idx) => {
    if (note.shape !== 'timeline' || !note.target?.trackId) return;
    const lane = tracksEl.querySelector<HTMLElement>(
      `.tl-track-lane[data-track-id="${CSS.escape(note.target.trackId)}"]`,
    );
    if (!lane) return;
    const ptsMs = note.ptsNs / 1_000_000;
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'tl-note-pin';
    pin.dataset.noteId = note.id;
    pin.dataset.ptsMs = String(ptsMs);
    pin.textContent = String(idx + 1);
    pin.style.left = `${msToX(ptsMs, pxPerSec).toFixed(1)}px`;
    pin.title = `#${idx + 1} [${note.timecode}] ${note.target.label}: ${note.text}`;
    pin.addEventListener('mouseenter', () => onHoverNote(note));
    pin.addEventListener('mouseleave', () => onHoverNote(null));
    pin.addEventListener('click', (ev) => {
      ev.stopPropagation();
      onClickNote(note);
    });
    lane.appendChild(pin);
  });
}

export function repositionTracksInPlace(tracksEl: HTMLElement, pxPerSec: number): void {
  tracksEl.querySelectorAll<HTMLElement>('.tl-clip').forEach((el) => {
    const startMs = Number(el.dataset.startMs ?? '0');
    const endMs = Number(el.dataset.endMs ?? '0');
    el.style.left = `${msToX(startMs, pxPerSec).toFixed(1)}px`;
    el.style.width = `${Math.max(8, msToPx(endMs - startMs, pxPerSec)).toFixed(1)}px`;
  });
  tracksEl.querySelectorAll<HTMLElement>('.tl-transition').forEach((el) => {
    const seamMs = Number(el.dataset.seamMs ?? '0');
    el.style.left = `${msToX(seamMs, pxPerSec).toFixed(1)}px`;
  });
  tracksEl.querySelectorAll<HTMLElement>('.tl-note-pin').forEach((el) => {
    const ptsMs = Number(el.dataset.ptsMs ?? '0');
    el.style.left = `${msToX(ptsMs, pxPerSec).toFixed(1)}px`;
  });
}

/**
 * Keeps clip titles and effect chips pinned inside the visible scroll viewport
 * when zoomed in on long clips (Premiere / DaVinci sticky clip label behavior).
 */
export function updateStickyClipOverlays(
  tracksEl: HTMLElement,
  scrollLeft: number,
  pxPerSec: number,
): void {
  const effectiveScroll = Math.max(0, scrollLeft) + TIMELINE_PAD_X;
  tracksEl.querySelectorAll<HTMLElement>('.tl-clip').forEach((clipEl) => {
    const overlay = clipEl.querySelector<HTMLElement>('.tl-clip-overlay');
    if (!overlay) return;
    const startMs = Number(clipEl.dataset.startMs ?? '0');
    const endMs = Number(clipEl.dataset.endMs ?? '0');
    const clipLeft = msToX(startMs, pxPerSec);
    const clipWidth = Math.max(8, msToPx(endMs - startMs, pxPerSec));
    const hiddenLeft = effectiveScroll - clipLeft;

    if (hiddenLeft > 0 && clipWidth > 48) {
      const shift = Math.min(hiddenLeft, Math.max(0, clipWidth - 48));
      overlay.style.transform = `translateX(${shift.toFixed(1)}px)`;
      overlay.style.maxWidth = `${Math.max(40, clipWidth - shift).toFixed(1)}px`;
    } else if (overlay.style.transform) {
      overlay.style.transform = '';
      overlay.style.maxWidth = '';
    }
  });
}

export function findTimelineTargetElement(
  tracksEl: HTMLElement,
  target: TimelineNoteTarget,
): HTMLElement | null {
  const trk = CSS.escape(target.trackId);
  if (target.kind === 'effect' && target.effectId) {
    const fx = CSS.escape(target.effectId);
    const clipPart = target.clipId ? `[data-clip-id="${CSS.escape(target.clipId)}"]` : '';
    return tracksEl.querySelector<HTMLElement>(
      `.tl-fx-chip[data-track-id="${trk}"]${clipPart}[data-effect-id="${fx}"]`,
    );
  }
  if (target.kind === 'transition' && target.transitionId) {
    return tracksEl.querySelector<HTMLElement>(
      `.tl-transition[data-track-id="${trk}"][data-transition-id="${CSS.escape(target.transitionId)}"]`,
    );
  }
  if (target.clipId) {
    return tracksEl.querySelector<HTMLElement>(
      `.tl-clip[data-track-id="${trk}"][data-clip-id="${CSS.escape(target.clipId)}"]`,
    );
  }
  if (target.kind === 'clip') {
    return tracksEl.querySelector<HTMLElement>(`.tl-clip-subtitle-sidecar[data-track-id="${trk}"]`);
  }
  return null;
}

export function extractTimelineTarget(
  el: HTMLElement | null,
): { target: TimelineNoteTarget; el: HTMLElement } | null {
  if (!el) return null;
  const fxEl = el.closest<HTMLElement>('.tl-fx-chip');
  if (fxEl) {
    const parentClip = fxEl.closest<HTMLElement>('.tl-clip');
    const startMs =
      parentClip?.dataset.startMs !== undefined ? Number(parentClip.dataset.startMs) : undefined;
    const endMs =
      parentClip?.dataset.endMs !== undefined ? Number(parentClip.dataset.endMs) : undefined;
    return {
      el: fxEl,
      target: {
        kind: 'effect',
        trackId: fxEl.dataset.trackId ?? '',
        clipId: fxEl.dataset.clipId || undefined,
        effectId: fxEl.dataset.effectId || undefined,
        label: fxEl.dataset.label ?? fxEl.textContent ?? 'effect',
        ...(Number.isFinite(startMs) ? { startMs } : {}),
        ...(Number.isFinite(endMs) ? { endMs } : {}),
      },
    };
  }
  const trEl = el.closest<HTMLElement>('.tl-transition');
  if (trEl) {
    return {
      el: trEl,
      target: {
        kind: 'transition',
        trackId: trEl.dataset.trackId ?? '',
        transitionId: trEl.dataset.transitionId || undefined,
        label: trEl.dataset.label ?? 'transition',
      },
    };
  }
  const clipEl = el.closest<HTMLElement>('.tl-clip');
  if (clipEl) {
    return {
      el: clipEl,
      target: {
        kind: 'clip',
        trackId: clipEl.dataset.trackId ?? '',
        clipId: clipEl.dataset.clipId || undefined,
        label: clipEl.dataset.label ?? clipEl.dataset.clipId ?? 'clip',
        startMs: Number(clipEl.dataset.startMs ?? '0'),
        endMs: Number(clipEl.dataset.endMs ?? '0'),
      },
    };
  }
  return null;
}
