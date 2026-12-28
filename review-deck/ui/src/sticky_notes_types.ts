import type { VideoRectCss } from './canvas_renderer';
export { formatTimecode } from './controls';

export type AnnotationMode = 'pin' | 'rect' | 'lasso';
export type NoteShape = AnnotationMode;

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
  text: string;
}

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
  onApplyNotes: (notes: ReviewStickyNote[], draftPath: string) => Promise<{ sent: boolean; message: string }>;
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
  if (shape === 'rect') return '画框';
  if (shape === 'lasso') return '划圈';
  return '点选';
}

export function parseServerNotes(
  rawNotes: unknown[],
  allocId: () => string,
): ReviewStickyNote[] {
  const parsed: ReviewStickyNote[] = [];
  for (const item of rawNotes) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<ReviewStickyNote>;
    if (typeof obj.text !== 'string' || !obj.text.trim()) continue;
    parsed.push({
      id: typeof obj.id === 'string' && obj.id ? obj.id : allocId(),
      shape: obj.shape === 'rect' || obj.shape === 'lasso' ? obj.shape : 'pin',
      ptsNs: typeof obj.ptsNs === 'number' ? obj.ptsNs : 0,
      timecode: typeof obj.timecode === 'string' ? obj.timecode : '00:00:00.000',
      normX: typeof obj.normX === 'number' ? obj.normX : 0.5,
      normY: typeof obj.normY === 'number' ? obj.normY : 0.5,
      rect: obj.rect,
      contour: Array.isArray(obj.contour) ? obj.contour : undefined,
      text: obj.text,
    });
  }
  return parsed;
}

export function formatTriggerPromptForAgent(notes: ReviewStickyNote[], draftPath: string): string {
  const filePart = draftPath ? `（${draftPath}）` : '';
  return `请获取我在 YACut Review Deck${filePart}中标记的 ${notes.length} 条修改意见（运行 yacut preview notes --json，若当前宿主已连接 MCP 则调用 get_review_notes），按意见重新剪辑草稿、运行 yacut validate 校验通过后重新加载预览，并清空已处理标记（yacut preview clear-notes --json 或 clear_review_notes）。`;
}

export function formatNotesForAgent(notes: ReviewStickyNote[], draftPath: string): string {
  const lines: string[] = [
    '请根据以下在 YACut 预览中标记的修改意见，重新剪辑草稿并调用 open_preview 重新加载更新后的草稿：',
  ];
  if (draftPath) {
    lines.push(`- 当前预览文件：${draftPath}`);
  }
  lines.push('');
  lines.push(`修改意见（共 ${notes.length} 条）：`);
  notes.forEach((n, idx) => {
    if (n.shape === 'rect' && n.rect) {
      const x1 = Math.round(n.rect.x1 * 100);
      const y1 = Math.round(n.rect.y1 * 100);
      const x2 = Math.round(n.rect.x2 * 100);
      const y2 = Math.round(n.rect.y2 * 100);
      const cx = Math.round(((n.rect.x1 + n.rect.x2) / 2) * 100);
      const cy = Math.round(((n.rect.y1 + n.rect.y2) / 2) * 100);
      const w = x2 - x1;
      const h = y2 - y1;
      lines.push(
        `${idx + 1}. [@${n.timecode} | 框选区域 x=${x1}%..${x2}%, y=${y1}%..${y2}% (中心 ${cx}%, ${cy}%, 尺寸 ${w}%×${h}%)] ${n.text}`,
      );
    } else if (n.shape === 'lasso' && n.rect && n.contour && n.contour.length >= 3) {
      const x1 = Math.round(n.rect.x1 * 100);
      const y1 = Math.round(n.rect.y1 * 100);
      const x2 = Math.round(n.rect.x2 * 100);
      const y2 = Math.round(n.rect.y2 * 100);
      const cx = Math.round(((n.rect.x1 + n.rect.x2) / 2) * 100);
      const cy = Math.round(((n.rect.y1 + n.rect.y2) / 2) * 100);
      const w = x2 - x1;
      const h = y2 - y1;
      const contourSample = n.contour
        .slice(0, 16)
        .map((p) => `(${Math.round(p.x * 100)}%,${Math.round(p.y * 100)}%)`)
        .join(' ');
      lines.push(
        `${idx + 1}. [@${n.timecode} | 圈选闭合区域 外接框 x=${x1}%..${x2}%, y=${y1}%..${y2}% (中心 ${cx}%, ${cy}%, 尺寸 ${w}%×${h}%); 闭合轮廓: ${contourSample}] ${n.text}`,
      );
    } else {
      const px = Math.round(n.normX * 100);
      const py = Math.round(n.normY * 100);
      lines.push(`${idx + 1}. [@${n.timecode} | 点选位置 (${px}%, ${py}%)] ${n.text}`);
    }
  });
  lines.push('');
  lines.push('请完成修改、运行 yacut validate 校验无误后，立即调用 open_preview 重新加载最新草稿。');
  return lines.join('\n');
}
