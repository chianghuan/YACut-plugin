import { msg } from './i18n';
import type { TimelineClipItem, TimelineMessage, TimelineTrackItem } from './protocol';
import type { ReviewStickyNote, TimelineNoteTarget } from './sticky_notes_types';

const RULER_STEPS_MS = [
  50, 100, 200, 500, 1000, 2000, 5000, 10000, 15000, 30000, 60000, 120000, 300000,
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
  return track.clips.length > 0 && track.clips.every((c) => c.type === 'text');
}

export function trackKindBadge(track: TimelineTrackItem): { text: string; tone: string } {
  if (track.kind === 'audio') return { text: 'AUD', tone: 'audio' };
  if (track.kind === 'subtitle') return { text: 'SUB', tone: 'subtitle' };
  if (track.kind === 'effect') return { text: 'FX', tone: 'effect' };
  if (track.clips.length > 0 && track.clips.every((c) => c.type === 'text')) {
    return { text: 'TXT', tone: 'text' };
  }
  return { text: 'VID', tone: 'video' };
}

export function renderTrackLabels(labelsEl: HTMLElement, tracks: TimelineTrackItem[]): void {
  labelsEl.innerHTML = '';
  const spacer = document.createElement('div');
  spacer.className = 'tl-label-ruler-spacer';
  labelsEl.appendChild(spacer);

  for (const track of tracks) {
    const compact = isCompactTrack(track);
    const row = document.createElement('div');
    row.className = `tl-label-row tl-kind-${track.kind}${compact ? ' is-compact' : ''}`;
    const kindInfo = trackKindBadge(track);
    const badge = document.createElement('span');
    badge.className = `tl-label-kind tl-badge-${kindInfo.tone}`;
    badge.textContent = kindInfo.text;
    const name = document.createElement('span');
    name.className = 'tl-label-id';
    name.textContent = track.id;
    name.title = track.id;
    row.append(badge, name);
    labelsEl.appendChild(row);
  }

  const bottomSpacer = document.createElement('div');
  bottomSpacer.className = 'tl-label-bottom-spacer';
  labelsEl.appendChild(bottomSpacer);
}

export function renderTimelineRulers(params: {
  rulerEl: HTMLElement;
  rulerBottomEl: HTMLElement;
  scrollEl: HTMLElement;
  durationMs: number;
  pxPerSec: number;
  notes: ReviewStickyNote[];
  onHoverNote: (note: ReviewStickyNote | null) => void;
  onClickNote: (note: ReviewStickyNote) => void;
}): void {
  const {
    rulerEl,
    rulerBottomEl,
    scrollEl,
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

  const scrollLeft = scrollEl.scrollLeft;
  const viewW = Math.max(200, scrollEl.clientWidth);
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
  const kindClass = track.kind === 'effect' ? 'effect' : clip.type;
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

  const title = document.createElement('span');
  title.className = 'tl-clip-label';
  title.textContent = clip.speed !== 1 ? `${clip.label} (${clip.speed}×)` : clip.label;
  title.title = clip.label;
  overlay.appendChild(title);

  if (clip.effects.length > 0) {
    const fxRow = document.createElement('div');
    fxRow.className = 'tl-fx-chips';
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

export function buildTracksDom(
  tracksEl: HTMLElement,
  timeline: TimelineMessage,
  pxPerSec: number,
): void {
  tracksEl.innerHTML = '';
  const frag = document.createDocumentFragment();

  for (const track of timeline.tracks) {
    const compact = isCompactTrack(track);
    const lane = document.createElement('div');
    lane.className = `tl-track-lane tl-kind-${track.kind}${compact ? ' is-compact' : ''}`;
    lane.dataset.trackId = track.id;

    const clipEndById = new Map<string, number>();
    for (const clip of track.clips) {
      clipEndById.set(clip.id, clip.end_ms);
      lane.appendChild(createClipEl(track, clip, pxPerSec));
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
  return null;
}

export function extractTimelineTarget(
  el: HTMLElement | null,
): { target: TimelineNoteTarget; el: HTMLElement } | null {
  if (!el) return null;
  const fxEl = el.closest<HTMLElement>('.tl-fx-chip');
  if (fxEl) {
    return {
      el: fxEl,
      target: {
        kind: 'effect',
        trackId: fxEl.dataset.trackId ?? '',
        clipId: fxEl.dataset.clipId ?? undefined,
        effectId: fxEl.dataset.effectId ?? undefined,
        label: fxEl.dataset.label ?? fxEl.textContent ?? 'effect',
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
        transitionId: trEl.dataset.transitionId ?? undefined,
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
        clipId: clipEl.dataset.clipId ?? undefined,
        label: clipEl.dataset.label ?? clipEl.dataset.clipId ?? 'clip',
        startMs: Number(clipEl.dataset.startMs ?? '0'),
        endMs: Number(clipEl.dataset.endMs ?? '0'),
      },
    };
  }
  return null;
}
