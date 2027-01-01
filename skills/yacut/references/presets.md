# YACut Workflow & Export Presets Reference

Run `yacut presets --json` (Step 1) for exact bitrates, codecs, and resolutions. This reference covers **workflow/export selection rules, CLI overrides, and preflight compatibility checks**.

---

## 1. Workflow Presets (`--workflow <id>`)

Configure **editing color space, working precision, and timeline FPS** (orthogonal to export delivery):

| Workflow ID | Reference Canvas | Working Color Space & Precision | Default FPS | Best For |
| :--- | :---: | :--- | :---: | :--- |
| `sdr_rec709` | 1920×1080 | BT.709 SDR (auto precision, BT.2390 HDR→SDR) | 30 | Standard YouTube / Bilibili / web SDR |
| `short_video_vertical` | 1080×1920 | BT.709 SDR (vertical 9:16) | 30 | TikTok, Douyin, Reels, Shorts |
| `display_p3_wide` | 1920×1080 | Display P3 `float16` linear | 30 | Apple / wide-gamut mobile delivery |
| `hdr_bt2020` | 3840×2160 | BT.2020 HDR `float16` linear (203-nit ref) | 30 | HDR10 / HLG passthrough editing |
| `aces_2_0_cinema` | 3840×2160 | ACEScg (AP1 `float16` scene-linear, OCIO v2) | 23.976 | Multi-camera Log / cinema / multi-master |

---

## 2. Export Preset Decision Guide (`--preset <id>`)

Use `yacut presets --json` for full codec/bitrate specs. Choose by delivery category:

- **Platform SDR (`-14.0 LUFS` normalized)**: `youtube_1080p_sdr`, `youtube_4k_sdr`, `tiktok_1080p_vertical` *(locks 1080×1920 30 fps)*, `bilibili_1080p60` *(60 fps)*, `bilibili_4k60` *(HEVC 60 fps)*.
- **Web / No Loudness Normalization (`Target LUFS: none`)**: `web_compat_h264` (MP4 H.264, match canvas), `web_modern_av1` (MP4 AV1, royalty-free).
- **Platform HDR (`-14.0 LUFS`, 10-bit HEVC Main10)**: `youtube_4k_hdr10` (BT.2020 PQ + `mdcv`/`clli`), `mobile_hdr_hlg` (BT.2020 HLG). Pair with `hdr_bt2020` or `aces_2_0_cinema`.
- **Mezzanine Master & Proxy (`Target LUFS: none`, MOV ProRes All-Intra)**: `master_prores_422_hq`, `master_prores_4444_alpha` *(straight alpha)*, `proxy_prores`. Both `master_prores_*` presets default to `subtitle.mode = none` + `sidecar_format = srt` (clean master + sidecar `.srt`).
- **Transparent Alpha (`Target LUFS: none`)**: `alpha_webm_vp9` (cross-platform WebM VP9 straight alpha), `alpha_apple_hevc` (MOV HEVC `'muxa'`, **macOS VideoToolbox only**).
- **Audio-Only & Agent Speech**: `audio_master_wav` (48 kHz `f32le` WAV + `.srt` sidecar, `LUFS: none`), `audio_podcast_m4a` (AAC 192 kbps, **`-16.0 LUFS`**), `audio_asr_16k_wav` (16 kHz mono PCM WAV for ASR).

**Key Gotchas & Overrides**:
- **Default when `--preset` is omitted**: Omitting `--preset` defaults to container-inferred export matching canvas with no loudness normalization (explicit equivalent: `web_compat_h264`).
- **Resolution / FPS / Bitrate Overrides**: Any export preset can be overridden with `--width <N>`, `--height <N>`, `--fps <N|N/D>`, and `--bitrate <N>` (if explicit `--width`/`--height` differs >1% from draft `canvas` aspect ratio, preflight emits `video.aspect_ratio_mismatch`).
- **Short-edge auto-scaling**: Platform presets (`youtube_*`, `bilibili_*`) align the **short edge** to your draft `canvas` aspect ratio automatically (no unwanted letterboxing); `tiktok_1080p_vertical` locks 1080×1920.
- **Timeline FPS inheritance**: Draft v1 `canvas` has **no** `canvas.fps` field (`UNKNOWN_FIELD`). Presets without a locked FPS (`youtube_1080p_sdr`, `web_compat_h264`, `master_prores_*`, etc.) inherit `--workflow` timeline FPS (default `30`, or `23.976` for `aces_2_0_cinema`), not clip source FPS—override with `yacut export --fps <N>`.
- **Loudness**: `-14 LUFS` requires a platform preset (`youtube_*`, `tiktok_*`, `bilibili_*`, `mobile_hdr_hlg`); `web_compat_h264` and `web_modern_av1` do not loudness-normalize.

---

## 3. Preflight Compatibility Rules (`validate --workflow ... --preset ...`)

- **SDR Workflow → HDR Export**: Exporting `youtube_4k_hdr10` / `mobile_hdr_hlg` from `sdr_rec709` / `short_video_vertical` emits a **warning** (highlights clipped). Use `hdr_bt2020` or `aces_2_0_cinema`.
- **Platform-Locked Presets**: `alpha_apple_hevc` is **error** on Linux/Windows; use `alpha_webm_vp9` or `master_prores_4444_alpha`.
- **Aspect Ratio Mismatch**: Explicit `--width`/`--height` differing >1% from draft `canvas` emits `video.aspect_ratio_mismatch`.
- **Non-GPL Builds** (`allow_gpl_codecs: false` in `doctor --json`): Hardware encoders (VideoToolbox/NVENC/QSV/AMF/MediaFoundation/VA-API) run automatically; without hardware encoding, prefer `web_modern_av1` or `proxy_prores`.
