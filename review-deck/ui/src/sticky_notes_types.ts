import type { VideoRectCss } from './canvas_renderer';
import { msg } from './i18n';
import type { HitTestResultMessage } from './protocol';

export function formatTimecode(ns: number): string {
  const clampedMs = Math.max(0, Math.floor(ns / 1_000_000));
  const ms = clampedMs % 1000;
  const totalSec = Math.floor(clampedMs / 1000);
  const sec = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const min = totalMin % 60;
  const hr = Math.floor(totalMin / 60);
  const hh = String(hr).padStart(2, '0');
  const mm = String(min).padStart(2, '0');
  const ss = String(sec).padStart(2, '0');
  const mmm = String(ms).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${mmm}`;
}

export type AnnotationMode = 'pin' | 'rect' | 'lasso' | 'timeline';
export type NoteShape = AnnotationMode;

export interface TimelineNoteTarget {
  kind: 'clip' | 'effect' | 'transition';
  trackId: string;
  clipId?: string;
  effectId?: string;
  transitionId?: string;
  label: string;
  startMs?: number;
  endMs?: number;
}

export interface NormPoint {
  x: number;
  y: number;
}

export interface NormRect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface ReviewStickyNote {
  id: string;
  shape: AnnotationMode;
  ptsNs: number;
  timecode: string;
  /** Anchor point in normalized video coords (pin point, rect top-left, or lasso top-most point). */
  normX: number;
  normY: number;
  /** Present for 'rect' and 'lasso' (bounding box of the closed curve). */
  rect?: NormRect;
  /** Simplified closed contour points in normalized video coords (present for 'lasso'). */
  contour?: NormPoint[];
  /** Present for 'timeline' notes dropped directly on a clip, effect chip, or transition. */
  target?: TimelineNoteTarget;
  /** Hit-tested clip id from canvas object picking. */
  clip_id?: string;
  /** Hit-tested track id from canvas object picking. */
  track_id?: string;
  /** Local filesystem path to the visual annotation PNG snapshot for VLM agents. */
  annotated_image_path?: string;
  text: string;
}

export type ReviewNote = ReviewStickyNote;

export interface StickyNotesDeps {
  stageEl: HTMLElement;
  layerEl: HTMLElement;
  svgEl: SVGSVGElement;
  scrubberMarkersEl: HTMLElement;
  notesToggleBtn: HTMLButtonElement;
  notesDrawerEl: HTMLElement;
  applyNowBtn: HTMLButtonElement;
  toastEl: HTMLElement;
  getVideoRectCss: () => VideoRectCss | null;
  getPlaybackContext: () => {
    loaded: boolean;
    playing: boolean;
    ptsNs: number;
    durationNs: number;
    draftPath: string;
  };
  onPauseForNote: () => void;
  onSeekTo: (ptsNs: number) => void;
  onNotesChange?: (notes: ReviewStickyNote[]) => void;
  onHoverNote?: (note: ReviewStickyNote | null) => void;
  onEditingNoteChange?: (noteId: string | null) => void;
  onEditTimelineTarget?: (target: TimelineNoteTarget | undefined) => void;
  getTimelineNoteAnchorClientX?: (note: ReviewStickyNote) => number | null;
  onDismissExternalPopovers?: () => boolean;
  onPopoverClose?: () => void;
  getPreviewCanvas?: () => HTMLCanvasElement | null;
  onRequestHitTest?: (req: { req_id: number; pts_ns: number; x: number; y: number }) => boolean;
  onSaveAnnotationSnapshot?: (req: { note_id: string; png_base64: string }) => boolean;
  onHitTestHighlight?: (msg: HitTestResultMessage | null) => void;
  onApplyNotes: (
    notes: ReviewStickyNote[],
    draftPath: string,
  ) => Promise<{ sent: boolean; message: string }>;
}

export interface DraftPopoverState {
  mode: 'create' | 'edit';
  noteId?: string;
  shape: AnnotationMode;
  ptsNs: number;
  timecode: string;
  normX: number;
  normY: number;
  rect?: NormRect;
  contour?: NormPoint[];
  target?: TimelineNoteTarget;
  clip_id?: string;
  track_id?: string;
  /** Optional viewport X anchor for timeline notes so the popover opens above the target module/pin. */
  anchorClientX?: number;
  initialText: string;
}

export interface ActiveDrawState {
  pointerId: number;
  shape: 'rect' | 'lasso';
  startedDragging: boolean;
  startClientX: number;
  startClientY: number;
  ptsNs: number;
  timecode: string;
  start: NormPoint;
  current: NormPoint;
  rawPoints: NormPoint[];
}

export function shapeLabel(shape: AnnotationMode): string {
  const m = msg();
  if (shape === 'rect') return m.shapeRect;
  if (shape === 'lasso') return m.shapeLasso;
  if (shape === 'timeline') return m.shapeTimeline;
  return m.shapePin;
}

export function formatTimelineTargetBadge(target: TimelineNoteTarget): string {
  const m = msg();
  if (target.kind === 'effect') {
    const scope = target.clipId ? `${target.trackId}/${target.clipId}` : target.trackId;
    return `${m.fxPrefix} ${target.label} (${scope})`;
  }
  if (target.kind === 'transition') {
    return `${m.trPrefix} ${target.label} (${target.trackId})`;
  }
  const scope = target.clipId ? `${target.trackId}/${target.clipId}` : target.trackId;
  return `🎬 ${target.label} (${scope})`;
}

export function parseServerNotes(rawNotes: unknown[], allocId: () => string): ReviewStickyNote[] {
  const parsed: ReviewStickyNote[] = [];
  const seenIds = new Set<string>();
  for (const item of rawNotes) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<ReviewStickyNote>;
    if (typeof obj.text !== 'string' || !obj.text.trim()) continue;
    let id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : '';
    while (!id || seenIds.has(id)) {
      id = allocId();
    }
    seenIds.add(id);
    parsed.push({
      id,
      shape:
        obj.shape === 'rect' || obj.shape === 'lasso' || obj.shape === 'timeline'
          ? obj.shape
          : 'pin',
      ptsNs: typeof obj.ptsNs === 'number' ? obj.ptsNs : 0,
      timecode: typeof obj.timecode === 'string' ? obj.timecode : '00:00:00.000',
      normX: typeof obj.normX === 'number' ? obj.normX : 0.5,
      normY: typeof obj.normY === 'number' ? obj.normY : 0.5,
      rect: obj.rect,
      contour: Array.isArray(obj.contour) ? obj.contour : undefined,
      target: obj.target,
      clip_id:
        typeof obj.clip_id === 'string' && obj.clip_id.trim() ? obj.clip_id.trim() : undefined,
      track_id:
        typeof obj.track_id === 'string' && obj.track_id.trim() ? obj.track_id.trim() : undefined,
      annotated_image_path:
        typeof obj.annotated_image_path === 'string' && obj.annotated_image_path.trim()
          ? obj.annotated_image_path.trim()
          : undefined,
      text: obj.text,
    });
  }
  return parsed;
}

export function formatTriggerPromptForAgent(notes: ReviewStickyNote[], draftPath: string): string {
  return msg().triggerPrompt(notes.length, draftPath);
}
