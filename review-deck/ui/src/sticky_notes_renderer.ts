import { msg } from './i18n';
import {
  buildClosedSmoothSvgPath,
  buildOpenPolylineSvgPath,
  normalizeRect,
} from './lasso_geometry';
import {
  type ActiveDrawState,
  type DraftPopoverState,
  formatTimelineTargetBadge,
  type NormPoint,
  type NormRect,
  type ReviewStickyNote,
  shapeLabel,
} from './sticky_notes_types';

const SVG_NS = 'http://www.w3.org/2000/svg';

export type NormToPxFn = (normX: number, normY: number) => { x: number; y: number };

export function formatPickedClipBadge(trackId?: string, clipId?: string): string {
  if (!clipId) return '';
  return trackId ? `${trackId}/${clipId}` : clipId;
}

export function renderStickySvg(params: {
  svgEl: SVGSVGElement;
  loaded: boolean;
  notes: ReviewStickyNote[];
  popoverState: DraftPopoverState | null;
  activeDraw: ActiveDrawState | null;
  toStagePx: NormToPxFn;
  onEditNote: (note: ReviewStickyNote) => void;
}): void {
  const { svgEl, loaded, notes, popoverState, activeDraw, toStagePx, onEditNote } = params;
  svgEl.innerHTML = '';
  if (!loaded) return;

  const addRectEl = (rect: NormRect, cls: string, onClick?: () => void, noteId?: string) => {
    const tl = toStagePx(rect.x1, rect.y1);
    const br = toStagePx(rect.x2, rect.y2);
    const el = document.createElementNS(SVG_NS, 'rect');
    el.setAttribute('x', tl.x.toFixed(1));
    el.setAttribute('y', tl.y.toFixed(1));
    el.setAttribute('width', Math.max(1, br.x - tl.x).toFixed(1));
    el.setAttribute('height', Math.max(1, br.y - tl.y).toFixed(1));
    el.setAttribute('rx', '4');
    el.setAttribute('class', cls);
    if (noteId) {
      el.setAttribute('data-note-id', noteId);
    }
    if (onClick) {
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onClick();
      });
    }
    svgEl.appendChild(el);
  };

  const addClosedCurveEl = (
    contour: NormPoint[],
    cls: string,
    onClick?: () => void,
    noteId?: string,
  ) => {
    const pxPts = contour.map((p) => toStagePx(p.x, p.y));
    const d = buildClosedSmoothSvgPath(pxPts);
    if (!d) return;
    const el = document.createElementNS(SVG_NS, 'path');
    el.setAttribute('d', d);
    el.setAttribute('class', cls);
    if (noteId) {
      el.setAttribute('data-note-id', noteId);
    }
    if (onClick) {
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onClick();
      });
    }
    svgEl.appendChild(el);
  };

  // 1. Committed rect & lasso shapes.
  const editingNoteId = popoverState?.mode === 'edit' ? popoverState.noteId : undefined;
  notes.forEach((note) => {
    const openEdit = () => onEditNote(note);
    const hl = editingNoteId && editingNoteId === note.id ? ' is-highlighted' : '';
    if (note.shape === 'rect' && note.rect) {
      addRectEl(note.rect, `sticky-shape sticky-shape-hit${hl}`, openEdit, note.id);
    } else if (note.shape === 'lasso' && note.contour && note.contour.length >= 3) {
      addClosedCurveEl(note.contour, `sticky-shape sticky-shape-hit${hl}`, openEdit, note.id);
    }
  });

  // 2. Pending (popover open, not yet saved) shape preview.
  if (popoverState && popoverState.mode === 'create') {
    if (popoverState.shape === 'rect' && popoverState.rect) {
      addRectEl(popoverState.rect, 'sticky-shape sticky-shape-draft');
    } else if (
      popoverState.shape === 'lasso' &&
      popoverState.contour &&
      popoverState.contour.length >= 3
    ) {
      addClosedCurveEl(popoverState.contour, 'sticky-shape sticky-shape-draft');
    }
  }

  // 3. Active in-progress drag preview.
  if (activeDraw?.startedDragging) {
    if (activeDraw.shape === 'rect') {
      const rect = normalizeRect(activeDraw.start, activeDraw.current);
      addRectEl(rect, 'sticky-shape sticky-shape-active');
    } else if (activeDraw.rawPoints.length >= 2) {
      const pxPts = activeDraw.rawPoints.map((p) => toStagePx(p.x, p.y));
      const d = buildOpenPolylineSvgPath(pxPts);
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', d);
      path.setAttribute('class', 'sticky-lasso-live');
      svgEl.appendChild(path);
    }
  }
}

export function renderStickyPins(params: {
  layerEl: HTMLElement;
  loaded: boolean;
  notes: ReviewStickyNote[];
  editingNoteId?: string;
  toStagePx: NormToPxFn;
  onEditNote: (note: ReviewStickyNote) => void;
}): void {
  const { layerEl, loaded, notes, editingNoteId, toStagePx, onEditNote } = params;
  for (const el of layerEl.querySelectorAll('.sticky-pin')) {
    el.remove();
  }
  if (!loaded) return;

  notes.forEach((note, idx) => {
    if (note.shape === 'timeline') return;
    const pin = document.createElement('button');
    pin.type = 'button';
    const hl = editingNoteId && editingNoteId === note.id ? ' is-highlighted' : '';
    pin.className = `sticky-pin sticky-pin-${note.shape}${hl}`;
    pin.dataset.noteId = note.id;
    pin.textContent = String(idx + 1);
    const clipBadge = formatPickedClipBadge(note.track_id, note.clip_id);
    pin.title = `#${idx + 1} [${shapeLabel(note.shape)} · ${note.timecode}${clipBadge ? ` · ${clipBadge}` : ''}] ${note.text}`;
    const { x, y } = toStagePx(note.normX, note.normY);
    pin.style.left = `${Math.round(x)}px`;
    pin.style.top = `${Math.round(y)}px`;

    pin.addEventListener('click', (ev: MouseEvent) => {
      ev.stopPropagation();
      onEditNote(note);
    });

    layerEl.appendChild(pin);
  });
}

export function renderScrubberNoteMarkers(params: {
  scrubberMarkersEl: HTMLElement;
  durationNs: number;
  notes: ReviewStickyNote[];
}): void {
  const { scrubberMarkersEl, durationNs, notes } = params;
  scrubberMarkersEl.innerHTML = '';
  if (durationNs <= 0 || notes.length === 0) return;

  notes.forEach((note, idx) => {
    const dot = document.createElement('span');
    dot.className = 'scrubber-note-dot';
    const pct = Math.min(100, Math.max(0, (note.ptsNs / durationNs) * 100));
    dot.style.left = `${pct}%`;
    dot.title = `#${idx + 1} [${shapeLabel(note.shape)} · ${note.timecode}] ${note.text}`;
    scrubberMarkersEl.appendChild(dot);
  });
}

export function renderNotesDrawer(params: {
  notesDrawerEl: HTMLElement;
  drawerOpen: boolean;
  notes: ReviewStickyNote[];
  onCloseDrawer: () => void;
  onClearAll: () => void;
  onSelectNote: (note: ReviewStickyNote) => void;
  onHoverNote?: (note: ReviewStickyNote | null) => void;
  onDeleteNote: (noteId: string) => void;
}): void {
  const {
    notesDrawerEl,
    drawerOpen,
    notes,
    onCloseDrawer,
    onClearAll,
    onSelectNote,
    onHoverNote,
    onDeleteNote,
  } = params;
  if (!drawerOpen || notes.length === 0) {
    notesDrawerEl.hidden = true;
    notesDrawerEl.innerHTML = '';
    return;
  }

  notesDrawerEl.hidden = false;
  notesDrawerEl.innerHTML = '';

  const m = msg();
  const header = document.createElement('div');
  header.className = 'notes-drawer-header';
  header.innerHTML = `
    <span>${m.notesHeader(notes.length)}</span>
    <div style="display:flex;align-items:center;gap:6px;">
      <span class="notes-clear-prompt" data-action="clear-prompt" hidden>${m.clearConfirmPrompt}</span>
      <button type="button" class="sticky-btn sticky-btn-danger" data-action="clear-all">${m.clearAll}</button>
      <button type="button" class="sticky-btn" data-action="cancel-clear" hidden>${m.cancel}</button>
      <button type="button" class="sticky-close-btn" data-action="close-drawer" aria-label="${m.close}">×</button>
    </div>
  `;
  header.querySelector('[data-action="close-drawer"]')?.addEventListener('click', onCloseDrawer);
  const clearPrompt = header.querySelector<HTMLElement>('[data-action="clear-prompt"]');
  const clearBtn = header.querySelector<HTMLButtonElement>('[data-action="clear-all"]');
  const cancelClearBtn = header.querySelector<HTMLButtonElement>('[data-action="cancel-clear"]');
  if (clearBtn) {
    let armed = false;
    let resetTimer: number | null = null;
    const resetConfirm = () => {
      armed = false;
      clearBtn.classList.remove('is-confirming');
      clearBtn.textContent = m.clearAll;
      if (clearPrompt) clearPrompt.hidden = true;
      if (cancelClearBtn) cancelClearBtn.hidden = true;
      if (resetTimer !== null) {
        window.clearTimeout(resetTimer);
        resetTimer = null;
      }
    };
    cancelClearBtn?.addEventListener('click', resetConfirm);
    clearBtn.addEventListener('click', () => {
      if (!armed) {
        armed = true;
        clearBtn.classList.add('is-confirming');
        clearBtn.textContent = m.confirm;
        if (clearPrompt) clearPrompt.hidden = false;
        if (cancelClearBtn) cancelClearBtn.hidden = false;
        resetTimer = window.setTimeout(resetConfirm, 5000);
        return;
      }
      resetConfirm();
      onClearAll();
    });
  }
  notesDrawerEl.appendChild(header);

  const list = document.createElement('div');
  list.className = 'notes-drawer-list';
  list.addEventListener('mouseleave', () => onHoverNote?.(null));
  notes.forEach((note, idx) => {
    const item = document.createElement('div');
    item.className = 'notes-drawer-item';
    item.addEventListener('mouseenter', () => onHoverNote?.(note));
    item.addEventListener('mouseleave', () => onHoverNote?.(null));

    const body = document.createElement('button');
    body.type = 'button';
    body.className = 'notes-drawer-item-body';
    const clipBadge = !note.target ? formatPickedClipBadge(note.track_id, note.clip_id) : '';
    body.innerHTML = `
      <span class="notes-drawer-badge">#${idx + 1}</span>
      <span class="notes-drawer-kind">${shapeLabel(note.shape)}</span>
      <span class="notes-drawer-tc">${note.timecode}</span>
      ${clipBadge ? '<span class="notes-drawer-clip-badge"></span>' : ''}
      <span class="notes-drawer-text"></span>
    `;
    if (clipBadge) {
      const clipBadgeEl = body.querySelector('.notes-drawer-clip-badge') as HTMLElement | null;
      if (clipBadgeEl) {
        clipBadgeEl.textContent = clipBadge;
        clipBadgeEl.title = clipBadge;
      }
    }
    (body.querySelector('.notes-drawer-text') as HTMLElement).textContent = note.target
      ? `[${formatTimelineTargetBadge(note.target)}] ${note.text}`
      : note.text;
    body.addEventListener('click', () => onSelectNote(note));

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'sticky-close-btn';
    del.textContent = '×';
    del.title = m.delete;
    del.addEventListener('click', (ev) => {
      ev.stopPropagation();
      onDeleteNote(note.id);
    });

    item.appendChild(body);
    item.appendChild(del);
    list.appendChild(item);
  });
  notesDrawerEl.appendChild(list);
}

export function createStickyPopoverDom(params: {
  state: DraftPopoverState;
  noteNumber: number;
  onSave: (text: string) => void;
  onCancel: () => void;
  onDelete: () => void;
}): { pop: HTMLElement; textarea: HTMLTextAreaElement } {
  const { state, noteNumber, onSave, onCancel, onDelete } = params;
  const m = msg();
  const pop = document.createElement('div');
  pop.className = 'sticky-popover';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', m.noteDialogLabel);

  let geoText: string;
  if (state.shape === 'timeline' && state.target) {
    geoText = formatTimelineTargetBadge(state.target);
  } else if (state.rect && (state.shape === 'rect' || state.shape === 'lasso')) {
    const cx = Math.round(((state.rect.x1 + state.rect.x2) / 2) * 100);
    const cy = Math.round(((state.rect.y1 + state.rect.y2) / 2) * 100);
    const rw = Math.round((state.rect.x2 - state.rect.x1) * 100);
    const rh = Math.round((state.rect.y2 - state.rect.y1) * 100);
    geoText = `${shapeLabel(state.shape)} · ${m.geoCenter(cx, cy, rw, rh)}`;
  } else {
    const pctX = Math.round(state.normX * 100);
    const pctY = Math.round(state.normY * 100);
    geoText = `${m.shapePin} · (${pctX}%, ${pctY}%)`;
  }

  pop.innerHTML = `
    <div class="sticky-popover-header">
      <span class="sticky-popover-meta">#${noteNumber} · ${state.timecode} · ${geoText}</span>
      <button type="button" class="sticky-close-btn" aria-label="${m.close}">×</button>
    </div>
    <div class="sticky-popover-clip-row" hidden>
      <span class="sticky-popover-clip-badge"></span>
    </div>
    <textarea class="sticky-textarea" rows="3" placeholder="${m.notePlaceholder}"></textarea>
    <div class="sticky-popover-actions">
      ${state.mode === 'edit' ? `<button type="button" class="sticky-btn sticky-btn-danger" data-action="delete">${m.delete}</button>` : '<span></span>'}
      <div class="sticky-popover-actions-right">
        <button type="button" class="sticky-btn" data-action="cancel">${m.cancel}</button>
        <button type="button" class="sticky-btn sticky-btn-primary" data-action="save">${m.save}</button>
      </div>
    </div>
  `;

  updateStickyPopoverClipBadge(pop, state.track_id, state.clip_id);

  const textarea = pop.querySelector('.sticky-textarea') as HTMLTextAreaElement;
  textarea.value = state.initialText;

  const submit = () => {
    const text = textarea.value.trim();
    if (!text) {
      textarea.focus();
      return;
    }
    onSave(text);
  };

  pop.querySelector('.sticky-close-btn')?.addEventListener('click', onCancel);
  pop.querySelector('[data-action="cancel"]')?.addEventListener('click', onCancel);
  pop.querySelector('[data-action="save"]')?.addEventListener('click', submit);
  pop.querySelector('[data-action="delete"]')?.addEventListener('click', onDelete);

  textarea.addEventListener('keydown', (ev: KeyboardEvent) => {
    if (ev.key === 'Enter' && !ev.shiftKey) {
      ev.preventDefault();
      submit();
    } else if (ev.key === 'Escape') {
      ev.preventDefault();
      onCancel();
    }
  });

  return { pop, textarea };
}

export function updateStickyPopoverClipBadge(
  pop: HTMLElement,
  trackId?: string,
  clipId?: string,
): void {
  const row = pop.querySelector<HTMLElement>('.sticky-popover-clip-row');
  const badge = pop.querySelector<HTMLElement>('.sticky-popover-clip-badge');
  if (!row || !badge) return;
  const label = formatPickedClipBadge(trackId, clipId);
  if (label) {
    badge.textContent = label;
    badge.title = label;
    row.hidden = false;
  } else {
    badge.textContent = '';
    row.hidden = true;
  }
}

export function positionStickyPopover(
  pop: HTMLElement,
  stageRect: DOMRect,
  anchorPx: { x: number; y: number },
  opts?: { centerAbove?: boolean },
): void {
  const popW = pop.offsetWidth || 276;
  const popH = pop.offsetHeight || 156;
  const pad = 10;

  let left: number;
  let top: number;

  if (opts?.centerAbove) {
    left = anchorPx.x - popW * 0.5;
    left = Math.max(pad, Math.min(stageRect.width - popW - pad, left));
    top = Math.max(pad, Math.min(stageRect.height - popH - pad, anchorPx.y - popH - 8));
  } else {
    left = anchorPx.x + 14;
    if (left + popW + pad > stageRect.width) {
      left = anchorPx.x - popW - 14;
    }
    left = Math.max(pad, Math.min(stageRect.width - popW - pad, left));

    top = anchorPx.y - 16;
    if (top + popH + pad > stageRect.height) {
      top = stageRect.height - popH - pad;
    }
    top = Math.max(pad, top);
  }

  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${Math.round(top)}px`;
}

export function isIgnoredStageTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return true;
  return Boolean(
    el.closest('#empty-state') ||
      el.closest('.sticky-pin') ||
      el.closest('.sticky-popover') ||
      el.closest('#notes-drawer, .notes-drawer') ||
      el.closest('#agent-status-bar, .agent-status-bar') ||
      el.closest('#error-banner, #reload-error-banner, #toast-banner') ||
      el.closest('.sticky-shape-hit') ||
      el.closest('[data-stage-ui]'),
  );
}
