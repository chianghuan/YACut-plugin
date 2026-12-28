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
  state: PlaybackState;
  pts_ns: number;
  volume: number;
  muted: boolean;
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
  | { type: 'play' }
  | { type: 'pause' }
  | { type: 'seek'; pts_ns: number }
  | { type: 'scrub_begin' }
  | { type: 'scrub_to'; pts_ns: number }
  | { type: 'scrub_end'; pts_ns?: number }
  | { type: 'set_volume'; volume: number }
  | { type: 'set_mute'; muted: boolean }
  | { type: 'get_state' }
  | { type: 'set_review_notes'; notes: unknown[] }
  | { type: 'get_review_notes' }
  | { type: 'clear_review_notes' }
  | { type: 'shutdown' };

const HEADER_BYTES = 28;
const MAGIC_Y = 0x59; // 'Y'
const MAGIC_C = 0x43; // 'C'
const MAGIC_F = 0x46; // 'F'
const MAGIC_R = 0x52; // 'R'

const STATE_TABLE: readonly PlaybackState[] = [
  'stopped',
  'playing',
  'paused',
  'scrubbing',
];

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
