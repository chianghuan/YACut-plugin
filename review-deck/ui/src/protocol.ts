export type PlaybackState = 'stopped' | 'playing' | 'paused' | 'scrubbing';

export interface PreviewStateMessage {
  type: 'state';
  loaded: boolean;
  draft_path: string;
  resource_root: string;
  duration_ns: number;
  fps: number;
  width: number;
  height: number;
  preview_max_edge?: number;
  preview_width?: number;
  preview_height?: number;
  preview_fps?: number;
  state: PlaybackState;
  pts_ns: number;
  volume: number;
  muted: boolean;
  speed?: number;
  error: string | null;
}

export interface ReviewNotesMessage {
  type: 'review_notes';
  draft_path: string;
  resource_root: string;
  notes: unknown[];
}

export interface AgentStatusMessage {
  type: 'agent_status';
  status: 'editing' | 'updated';
  note_count?: number;
  draft_path?: string;
}

export type ExportJobState = 'idle' | 'running' | 'completed' | 'cancelled' | 'failed' | 'paused';

export interface ExportStatusMessage {
  type: 'export_status';
  state: ExportJobState;
  progress: number;
  committed_frames?: number;
  total_frames?: number;
  bytes_written?: number;
  elapsed_ms?: number;
  output_path?: string;
  sidecar_paths?: string[];
  preset?: string;
  error?: string | null;
}

export interface BrowseSavePathResultMessage {
  type: 'browse_save_path_result';
  cancelled: boolean;
  path: string;
}

export interface BrowseOpenPathResultMessage {
  type: 'browse_open_path_result';
  cancelled: boolean;
  path: string;
}

export interface BrowseOpenFolderResultMessage {
  type: 'browse_open_folder_result';
  cancelled: boolean;
  path: string;
  has_draft_json: boolean;
  draft_path: string;
}

export interface DraftJsonMessage {
  type: 'draft_json';
  draft_path: string;
  content: string;
  error: string | null;
}

export interface CapabilityEntry {
  supported: boolean;
  reason: string;
}

export interface ExportCapabilitiesMessage {
  type: 'export_capabilities';
  is_macos: boolean;
  allow_gpl_codecs: boolean;
  has_hw_h264: boolean;
  has_hw_hevc: boolean;
  codecs: Record<string, CapabilityEntry>;
  presets: Record<string, CapabilityEntry>;
}

export interface TimelineEffectItem {
  id: string;
  asset: string;
  label: string;
  bypass: boolean;
  local_span?: boolean;
}

export interface TimelineTransitionItem {
  id: string;
  from_clip: string;
  to_clip: string;
  asset: string;
  label: string;
  duration_ms: number;
  bypass: boolean;
}

export interface TimelineClipItem {
  id: string;
  type: 'video' | 'image' | 'audio' | 'text' | 'effect' | 'adjustment' | 'graphic' | 'generator';
  asset: string;
  label: string;
  start_ms: number;
  end_ms: number;
  source_in_ms: number;
  speed: number;
  reversed: boolean;
  effects: TimelineEffectItem[];
}

export interface TimelineTrackMatte {
  track?: string;
  from_effect?: string;
  port?: string;
  mode?: string;
  invert?: boolean;
}

export interface TimelineTrackItem {
  id: string;
  name?: string;
  kind: 'video' | 'audio' | 'subtitle' | 'effect';
  guide?: boolean;
  matte?: TimelineTrackMatte;
  clips: TimelineClipItem[];
  transitions: TimelineTransitionItem[];
}

export interface TimelineMessage {
  type: 'timeline';
  duration_ms: number;
  fps: number;
  canvas?: { width: number; height: number };
  tracks: TimelineTrackItem[];
}

export interface ClipBoundsMessage {
  type: 'clip_bounds';
  req_id: number;
  track_id: string;
  clip_id: string;
  pts_ns: number;
  visible: boolean;
  clipped_empty?: boolean;
  corners: Array<{ x: number; y: number }>;
  aabb: { min_x: number; min_y: number; max_x: number; max_y: number } | null;
  anchor: { x: number; y: number } | null;
  rotation_deg: number;
}

export interface HitTestResultMessage {
  type: 'hit_test_result';
  req_id: number;
  hit: boolean;
  track_id: string;
  clip_id: string;
  pts_ns: number;
  corners?: Array<{ x: number; y: number }>;
  aabb?: { min_x: number; min_y: number; max_x: number; max_y: number } | null;
  anchor?: { x: number; y: number } | null;
  rotation_deg?: number;
}

export interface AnnotationSnapshotSavedMessage {
  type: 'annotation_snapshot_saved';
  note_id: string;
  annotated_image_path: string;
  ok?: boolean;
  error?: string | null;
}

export interface DraftReloadedMessage {
  type: 'draft_reloaded';
  pts_ns: number;
  change_level?: string;
}

export interface ReloadErrorMessage {
  type: 'reload_error';
  error: string;
}

export interface MediaImportedMessage {
  type: 'media_imported';
  mode: 'append_to_draft' | 'import_only';
  count: number;
  files: string[];
}

export interface HistoryEntry {
  rev: number;
  file: string;
  ts: string;
  sha256: string;
  trigger: string;
  change_level: string;
  note: string;
  asset_count: number;
}

export interface HistoryListMessage {
  type: 'history_list';
  ok: boolean;
  draft_path?: string;
  cursor?: number;
  max_entries?: number;
  can_undo?: boolean;
  can_redo?: boolean;
  entries?: HistoryEntry[];
  error?: string;
}

export interface HistoryRestoreMessage {
  type: 'history_undo' | 'history_redo' | 'history_restore';
  ok: boolean;
  draft_path?: string;
  from_rev?: number;
  to_rev?: number;
  note?: string;
  auto_saved_external?: boolean;
  drifted_assets?: string[];
  warnings?: string[];
  error?: string;
}

export interface PreviewConnectionInfo {
  wsUrl: string;
  token?: string;
  draftPath?: string;
  resourceRoot?: string;
}

export interface DecodedFrame {
  codec: number;
  state: PlaybackState;
  ptsNs: number;
  frameIndex: number;
  width: number;
  height: number;
  jpegBytes: Uint8Array;
}

export type ClientCommand =
  | { type: 'load'; draft_path: string; resource_root?: string }
  | { type: 'unload' }
  | { type: 'play' }
  | { type: 'pause' }
  | { type: 'seek'; pts_ns: number }
  | { type: 'scrub_begin' }
  | { type: 'scrub_to'; pts_ns: number }
  | { type: 'scrub_end'; pts_ns?: number }
  | { type: 'set_volume'; volume: number }
  | { type: 'set_mute'; muted: boolean }
  | { type: 'set_speed'; speed: number }
  | { type: 'get_state' }
  | { type: 'set_review_notes'; notes: unknown[] }
  | { type: 'get_review_notes' }
  | { type: 'clear_review_notes' }
  | { type: 'set_preview_settings'; max_edge?: number; fps?: number }
  | {
      type: 'start_export';
      preset: string;
      output_path?: string;
      resolution?: string;
      fps?: number;
      codec?: string;
      quality?: string;
      format?: string;
      subtitle_mode?: string;
      subtitle_sidecar?: string;
    }
  | { type: 'cancel_export' }
  | { type: 'browse_save_path'; default_path?: string; format?: string }
  | { type: 'browse_open_path'; initial_path?: string }
  | { type: 'browse_open_folder'; initial_path?: string }
  | { type: 'workspace_add_media'; workspace_dir?: string }
  | { type: 'workspace_create_blank_draft'; workspace_dir?: string }
  | { type: 'draft_append_media'; mode?: 'append_to_draft' | 'import_only' }
  | { type: 'get_draft_json' }
  | { type: 'get_clip_bounds'; req_id: number; track_id: string; clip_id: string; pts_ns: number }
  | { type: 'hit_test'; req_id: number; pts_ns: number; x: number; y: number }
  | { type: 'save_annotation_snapshot'; note_id: string; png_base64: string }
  | { type: 'set_canvas_aspect'; width: number; height: number }
  | { type: 'history_list'; limit?: number }
  | { type: 'history_undo'; steps?: number }
  | { type: 'history_redo'; steps?: number }
  | { type: 'history_restore'; rev: number }
  | { type: 'shutdown' };

const HEADER_BYTES = 28;
const MAGIC_Y = 0x59; // 'Y'
const MAGIC_C = 0x43; // 'C'
const MAGIC_F = 0x46; // 'F'
const MAGIC_R = 0x52; // 'R'

const STATE_TABLE: readonly PlaybackState[] = ['stopped', 'playing', 'paused', 'scrubbing'];

export function parseBinaryFrame(buffer: ArrayBuffer): DecodedFrame | null {
  if (buffer.byteLength <= HEADER_BYTES) {
    return null;
  }
  const view = new DataView(buffer);
  if (
    view.getUint8(0) !== MAGIC_Y ||
    view.getUint8(1) !== MAGIC_C ||
    view.getUint8(2) !== MAGIC_F ||
    view.getUint8(3) !== MAGIC_R
  ) {
    return null;
  }

  const codec = view.getUint8(4);
  if (codec !== 1) {
    return null;
  }

  const stateByte = view.getUint8(5);
  const state: PlaybackState = STATE_TABLE[stateByte] ?? 'stopped';
  const ptsNsBig = view.getBigInt64(8, true);
  const frameIndex = view.getUint32(16, true);
  const width = view.getUint32(20, true);
  const height = view.getUint32(24, true);

  return {
    codec,
    state,
    ptsNs: Number(ptsNsBig),
    frameIndex,
    width,
    height,
    jpegBytes: new Uint8Array(buffer, HEADER_BYTES),
  };
}
