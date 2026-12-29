import type { Locale } from './types';

export type PresetId =
  | 'youtube_1080p_sdr'
  | 'bilibili_1080p60'
  | 'tiktok_1080p_vertical'
  | 'youtube_4k_sdr'
  | 'web_compat_h264'
  | 'master_prores_422_hq'
  | 'audio_podcast_m4a'
  | 'audio_master_wav';

const PRESET_NAMES: Record<Locale, Record<PresetId, string>> = {
  'zh-CN': {
    youtube_1080p_sdr: 'B站 / 通用 1080p',
    bilibili_1080p60: 'B站 / 1080p60 高帧',
    tiktok_1080p_vertical: '抖音 / 小红书 / 视频号',
    youtube_4k_sdr: 'B站 / 4K 超清',
    web_compat_h264: '微信 / 网页兼容',
    master_prores_422_hq: '剪映 / PR / 达芬奇',
    audio_podcast_m4a: '小宇宙 / 播客 M4A',
    audio_master_wav: '母带 / 后期 WAV',
  },
  'zh-TW': {
    youtube_1080p_sdr: 'YouTube / 通用 1080p',
    bilibili_1080p60: 'YouTube / 1080p60 高幀',
    tiktok_1080p_vertical: 'IG Reels / Shorts / TikTok',
    youtube_4k_sdr: 'YouTube / 4K 超清',
    web_compat_h264: 'LINE / 網頁相容',
    master_prores_422_hq: 'PR / DaVinci / FCPX',
    audio_podcast_m4a: 'Podcast / 音樂 M4A',
    audio_master_wav: '母帶 / 後製 WAV',
  },
  en: {
    youtube_1080p_sdr: 'YouTube / General 1080p',
    bilibili_1080p60: 'YouTube / Twitch 1080p60',
    tiktok_1080p_vertical: 'TikTok / Reels / Shorts',
    youtube_4k_sdr: 'YouTube / 4K UHD',
    web_compat_h264: 'Web / Discord / WhatsApp',
    master_prores_422_hq: 'Premiere / DaVinci / FCPX',
    audio_podcast_m4a: 'Podcast / Music (M4A)',
    audio_master_wav: 'Studio Master (WAV)',
  },
  ja: {
    youtube_1080p_sdr: 'YouTube / 汎用 1080p',
    bilibili_1080p60: 'YouTube / ニコニコ 60fps',
    tiktok_1080p_vertical: 'TikTok / Shorts / Reels',
    youtube_4k_sdr: 'YouTube / 4K 高画質',
    web_compat_h264: 'LINE / X / Web 互換',
    master_prores_422_hq: 'Premiere / DaVinci / FCPX',
    audio_podcast_m4a: 'ポッドキャスト / 音声 M4A',
    audio_master_wav: 'マスター / 編集用 WAV',
  },
  ko: {
    youtube_1080p_sdr: 'YouTube / 일반 1080p',
    bilibili_1080p60: 'YouTube / 치지직 60fps',
    tiktok_1080p_vertical: 'Shorts / Reels / TikTok',
    youtube_4k_sdr: 'YouTube / 4K UHD',
    web_compat_h264: '카카오톡 / 웹 호환',
    master_prores_422_hq: 'Premiere / DaVinci / FCPX',
    audio_podcast_m4a: '팟캐스트 / 오디오 M4A',
    audio_master_wav: '마스터 / 후반작업 WAV',
  },
  ru: {
    youtube_1080p_sdr: 'VK Video / Rutube 1080p',
    bilibili_1080p60: 'VK Video / 1080p60',
    tiktok_1080p_vertical: 'VK Клипы / Shorts / Reels',
    youtube_4k_sdr: 'Rutube / VK Video 4K',
    web_compat_h264: 'Telegram / Веб MP4',
    master_prores_422_hq: 'Premiere / DaVinci / FCPX',
    audio_podcast_m4a: 'Подкаст / Музыка M4A',
    audio_master_wav: 'Мастер / Студия WAV',
  },
  es: {
    youtube_1080p_sdr: 'YouTube / General 1080p',
    bilibili_1080p60: 'YouTube / Twitch 1080p60',
    tiktok_1080p_vertical: 'TikTok / Reels / Shorts',
    youtube_4k_sdr: 'YouTube / 4K UHD',
    web_compat_h264: 'WhatsApp / Web MP4',
    master_prores_422_hq: 'Premiere / DaVinci / FCPX',
    audio_podcast_m4a: 'Podcast / Música (M4A)',
    audio_master_wav: 'Máster de Estudio (WAV)',
  },
  fr: {
    youtube_1080p_sdr: 'YouTube / Général 1080p',
    bilibili_1080p60: 'YouTube / Twitch 1080p60',
    tiktok_1080p_vertical: 'TikTok / Reels / Shorts',
    youtube_4k_sdr: 'YouTube / 4K UHD',
    web_compat_h264: 'Web / WhatsApp MP4',
    master_prores_422_hq: 'Premiere / DaVinci / FCPX',
    audio_podcast_m4a: 'Podcast / Musique (M4A)',
    audio_master_wav: 'Master Studio (WAV)',
  },
  de: {
    youtube_1080p_sdr: 'YouTube / Standard 1080p',
    bilibili_1080p60: 'YouTube / Twitch 1080p60',
    tiktok_1080p_vertical: 'TikTok / Reels / Shorts',
    youtube_4k_sdr: 'YouTube / 4K UHD',
    web_compat_h264: 'WhatsApp / Web MP4',
    master_prores_422_hq: 'Premiere / DaVinci / FCPX',
    audio_podcast_m4a: 'Podcast / Musik (M4A)',
    audio_master_wav: 'Studio-Master (WAV)',
  },
  'pt-BR': {
    youtube_1080p_sdr: 'YouTube / Geral 1080p',
    bilibili_1080p60: 'YouTube / Twitch 1080p60',
    tiktok_1080p_vertical: 'TikTok / Reels / Shorts',
    youtube_4k_sdr: 'YouTube / 4K UHD',
    web_compat_h264: 'WhatsApp / Web MP4',
    master_prores_422_hq: 'Premiere / DaVinci / FCPX',
    audio_podcast_m4a: 'Podcast / Música (M4A)',
    audio_master_wav: 'Master de Estúdio (WAV)',
  },
  it: {
    youtube_1080p_sdr: 'YouTube / Generale 1080p',
    bilibili_1080p60: 'YouTube / Twitch 1080p60',
    tiktok_1080p_vertical: 'TikTok / Reels / Shorts',
    youtube_4k_sdr: 'YouTube / 4K UHD',
    web_compat_h264: 'WhatsApp / Web MP4',
    master_prores_422_hq: 'Premiere / DaVinci / FCPX',
    audio_podcast_m4a: 'Podcast / Musica (M4A)',
    audio_master_wav: 'Master Studio (WAV)',
  },
  vi: {
    youtube_1080p_sdr: 'YouTube / Phổ thông 1080p',
    bilibili_1080p60: 'YouTube / 1080p60',
    tiktok_1080p_vertical: 'TikTok / Reels / Shorts',
    youtube_4k_sdr: 'YouTube / 4K UHD',
    web_compat_h264: 'Zalo / Facebook / Web',
    master_prores_422_hq: 'Premiere / DaVinci / CapCut',
    audio_podcast_m4a: 'Podcast / Âm thanh (M4A)',
    audio_master_wav: 'Âm thanh gốc (WAV)',
  },
  th: {
    youtube_1080p_sdr: 'YouTube / ทั่วไป 1080p',
    bilibili_1080p60: 'YouTube / 1080p60',
    tiktok_1080p_vertical: 'TikTok / Reels / Shorts',
    youtube_4k_sdr: 'YouTube / 4K UHD',
    web_compat_h264: 'LINE / Facebook / Web',
    master_prores_422_hq: 'Premiere / DaVinci / FCPX',
    audio_podcast_m4a: 'พอดแคสต์ / เสียง (M4A)',
    audio_master_wav: 'มาสเตอร์สตูดิโอ (WAV)',
  },
  id: {
    youtube_1080p_sdr: 'YouTube / Umum 1080p',
    bilibili_1080p60: 'YouTube / 1080p60',
    tiktok_1080p_vertical: 'TikTok / Reels / Shorts',
    youtube_4k_sdr: 'YouTube / 4K UHD',
    web_compat_h264: 'WhatsApp / Web MP4',
    master_prores_422_hq: 'Premiere / DaVinci / CapCut',
    audio_podcast_m4a: 'Podcast / Musik (M4A)',
    audio_master_wav: 'Master Studio (WAV)',
  },
  ar: {
    youtube_1080p_sdr: 'YouTube / عام 1080p',
    bilibili_1080p60: 'YouTube / 1080p60',
    tiktok_1080p_vertical: 'TikTok / Reels / Shorts',
    youtube_4k_sdr: 'YouTube / 4K فائق الدقة',
    web_compat_h264: 'WhatsApp / ويب MP4',
    master_prores_422_hq: 'Premiere / DaVinci / FCPX',
    audio_podcast_m4a: 'بودكاست / صوت (M4A)',
    audio_master_wav: 'ماستر استوديو (WAV)',
  },
};

export function getPresetDisplayName(locale: Locale, id: PresetId): string {
  return PRESET_NAMES[locale]?.[id] ?? PRESET_NAMES.en[id];
}
