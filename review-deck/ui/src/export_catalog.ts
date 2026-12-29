import type { PresetId } from './i18n/preset_labels';

export interface ExportStartPayload {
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

export interface PresetOption {
  id: PresetId;
  spec: (srcFps: string, nativeSize: string, audioOnlyTag: string) => string;
  ext: string;
  defaultCodec: string; // '' for audio-only
  audioOnly?: boolean;
}

export const PRESETS: readonly PresetOption[] = [
  {
    id: 'youtube_1080p_sdr',
    spec: (f) => `H.264 · 1080p · ${f}`,
    ext: 'mp4',
    defaultCodec: 'h264',
  },
  { id: 'bilibili_1080p60', spec: () => 'H.264 · 1080p · 60fps', ext: 'mp4', defaultCodec: 'h264' },
  {
    id: 'tiktok_1080p_vertical',
    spec: () => 'H.264 · 9:16 · 30fps',
    ext: 'mp4',
    defaultCodec: 'h264',
  },
  { id: 'youtube_4k_sdr', spec: (f) => `H.264 · 2160p · ${f}`, ext: 'mp4', defaultCodec: 'h264' },
  {
    id: 'web_compat_h264',
    spec: (f, n) => `H.264 · ${n} · ${f}`,
    ext: 'mp4',
    defaultCodec: 'h264',
  },
  {
    id: 'master_prores_422_hq',
    spec: (f) => `ProRes · MOV · ${f}`,
    ext: 'mov',
    defaultCodec: 'prores',
  },
  {
    id: 'audio_podcast_m4a',
    spec: (_f, _n, a) => `${a} · AAC 192k · M4A`,
    ext: 'm4a',
    defaultCodec: '',
    audioOnly: true,
  },
  {
    id: 'audio_master_wav',
    spec: (_f, _n, a) => `${a} · PCM f32 · WAV`,
    ext: 'wav',
    defaultCodec: '',
    audioOnly: true,
  },
];

export const CODEC_OPTIONS: readonly {
  id: string;
  base: string;
  alphaKey: 'codecNoAlpha' | 'codecAlphaMacOnly' | 'codecAlphaWebm' | 'codecAlphaProres';
}[] = [
  { id: 'h264', base: 'H.264', alphaKey: 'codecNoAlpha' },
  { id: 'hevc', base: 'HEVC / H.265', alphaKey: 'codecAlphaMacOnly' },
  { id: 'av1', base: 'AV1', alphaKey: 'codecNoAlpha' },
  { id: 'vp9', base: 'VP9', alphaKey: 'codecAlphaWebm' },
  { id: 'prores', base: 'ProRes', alphaKey: 'codecAlphaProres' },
];

export const FORMAT_OPTIONS: readonly { id: string; label: string; audioOnly?: boolean }[] = [
  { id: 'mp4', label: 'MP4' },
  { id: 'mov', label: 'MOV' },
  { id: 'mkv', label: 'MKV' },
  { id: 'webm', label: 'WebM' },
  { id: 'm4a', label: 'M4A (Audio)', audioOnly: true },
  { id: 'wav', label: 'WAV (Audio)', audioOnly: true },
];

// Non-orthogonal codec <-> container compatibility matrix (first item is default container).
export const CODEC_CONTAINERS: Record<string, readonly string[]> = {
  h264: ['mp4', 'mov', 'mkv'],
  hevc: ['mp4', 'mov', 'mkv'],
  av1: ['mp4', 'mkv', 'webm'],
  vp9: ['webm', 'mkv'],
  prores: ['mov'],
};

export const CONTAINER_DEFAULT_CODEC: Record<string, string> = {
  mp4: 'h264',
  mov: 'prores',
  mkv: 'h264',
  webm: 'vp9',
};

export function replaceExtension(filePath: string, newExt: string): string {
  const trimmed = filePath.trim();
  if (!trimmed || !newExt) return trimmed;
  if (/\.[a-z0-9]{2,5}$/i.test(trimmed)) {
    return trimmed.replace(/\.[a-z0-9]{2,5}$/i, `.${newExt}`);
  }
  return trimmed;
}

export function formatElapsedMs(ms?: number): string {
  if (typeof ms !== 'number' || ms <= 0) return '';
  if (ms < 1000) return `${ms}ms`;
  const sec = ms / 1000;
  if (sec < 60) return `${sec.toFixed(1)}s`;
  const mins = Math.floor(sec / 60);
  const rem = Math.round(sec % 60);
  return `${mins}m ${rem}s`;
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function escapeAttr(s: string): string {
  return escapeHtml(s).replace(/"/g, '&quot;');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for sandboxed iframes.
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
