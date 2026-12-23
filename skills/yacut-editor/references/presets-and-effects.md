# YACut Presets & Official `.yafx` Effects Reference

All preset IDs below match `yacut presets --json` verbatim.

---

## 1. Workflow Presets (`--workflow <id>`)

Workflow presets configure the **editing color space, working precision, and reference frame rate**, orthogonal to export delivery format.

| Workflow ID | Reference Canvas | Working Color Space & Precision | Default FPS | Best For |
| :--- | :---: | :--- | :---: | :--- |
| `sdr_rec709` | 1920×1080 | BT.709 SDR (auto precision, built-in BT.2390 HDR→SDR) | 30 | Standard YouTube / Bilibili / web SDR edits |
| `short_video_vertical` | 1080×1920 | BT.709 SDR (vertical 9:16) | 30 | TikTok, Douyin, Instagram Reels, YouTube Shorts |
| `display_p3_wide` | 1920×1080 | Display P3 `float16` linear | 30 | Apple / wide-gamut mobile delivery |
| `hdr_bt2020` | 3840×2160 | BT.2020 HDR `float16` linear (203-nit ref white) | 30 | HDR10 / HLG passthrough editing |
| `aces_2_0_cinema` | 3840×2160 | ACEScg (AP1 `float16` scene-linear, OCIO v2) | 23.976 | Multi-camera Log / cinema / multi-master grading |

---

## 2. Export Presets (`--preset <id>`)

> **Short-edge auto-scaling**: Platform resolution presets (`youtube_1080p_sdr`, `youtube_4k_sdr`, `bilibili_1080p60`, `bilibili_4k60`, `youtube_4k_hdr10`) align the **short edge** to your draft `canvas` aspect ratio automatically (e.g., 16:9 → 1920×1080, 9:16 → 1080×1920) with zero unwanted letterboxing. `tiktok_1080p_vertical` locks 1080×1920.

### Platform SDR (`platform_sdr`)
| Preset ID | Container | Video Spec | Audio Spec | Target LUFS |
| :--- | :---: | :--- | :--- | :---: |
| `youtube_1080p_sdr` | MP4 (`fast_start`) | H.264 High, 1080p, VBR 10–15 Mbps, BT.709 8-bit | AAC-LC 48 kHz 384 kbps | `-14.0` |
| `youtube_4k_sdr` | MP4 (`fast_start`) | H.264 High, 4K, VBR 40–60 Mbps, BT.709 8-bit | AAC-LC 48 kHz 384 kbps | `-14.0` |
| `tiktok_1080p_vertical` | MP4 (`fast_start`) | H.264 High, 1080×1920 30 fps, VBR 12–18 Mbps | AAC-LC 48 kHz 192 kbps | `-14.0` |
| `bilibili_1080p60` | MP4 (`fast_start`) | H.264 High, 1080p 60 fps, VBR 12–16 Mbps | AAC-LC 48 kHz 320 kbps | `-14.0` |
| `bilibili_4k60` | MP4 (`fast_start`) | HEVC Main, 4K 60 fps, VBR 25–40 Mbps | AAC-LC 48 kHz 320 kbps | `-14.0` |
| `web_compat_h264` | MP4 (`fast_start`) | H.264 Main/High, match canvas, auto standard bitrate | AAC-LC 48 kHz 192 kbps | none |
| `web_modern_av1` | MP4 (`fast_start`) | AV1 8-bit, match canvas, auto high bitrate (royalty-free) | AAC-LC 48 kHz 192 kbps | none |

### Platform HDR (`platform_hdr`)
| Preset ID | Container | Video Spec | Audio Spec | Target LUFS |
| :--- | :---: | :--- | :--- | :---: |
| `youtube_4k_hdr10` | MP4 (`fast_start`) | HEVC Main10, 4K 10-bit, VBR 50–75 Mbps, BT.2020 PQ + `mdcv`/`clli` | AAC-LC 48 kHz 384 kbps | `-14.0` |
| `mobile_hdr_hlg` | MP4 (`fast_start`) | HEVC Main10, 10-bit, high auto bitrate, BT.2020 HLG | AAC-LC 48 kHz 192 kbps | `-14.0` |

### Mezzanine Master & Proxy (`master_proxy`)
| Preset ID | Container | Video Spec | Audio Spec | Target LUFS |
| :--- | :---: | :--- | :--- | :---: |
| `master_prores_422_hq` | MOV | ProRes 422 HQ, 10-bit 4:2:2 All-Intra, BT.709 Limited | PCM `f32le` 48 kHz | none |
| `master_prores_4444_alpha` | MOV | ProRes 4444, 10-bit 4:4:4 + Straight Alpha All-Intra | PCM `f32le` 48 kHz | none |
| `proxy_prores` | MOV | ProRes Proxy, 10-bit All-Intra, BT.709 Limited | PCM `s16le` 48 kHz | none |

### Transparent Alpha (`alpha`)
| Preset ID | Container | Video Spec | Audio Spec | Target LUFS |
| :--- | :---: | :--- | :--- | :---: |
| `alpha_webm_vp9` | WebM | VP9 Alpha (`preserve_alpha: true`), Straight Alpha, BT.709 | Opus 48 kHz 128 kbps | none |
| `alpha_apple_hevc` | MOV | HEVC Alpha (`'muxa'`, **macOS VideoToolbox only**) | AAC-LC 48 kHz 192 kbps | none |

### Audio-Only & Agent Speech (`audio`)
| Preset ID | Container | Video | Audio Spec | Target LUFS |
| :--- | :---: | :---: | :--- | :---: |
| `audio_master_wav` | WAV | disabled | PCM `f32le` 48 kHz Stereo | none |
| `audio_podcast_m4a` | M4A | disabled | AAC-LC 48 kHz Stereo 192 kbps | `-16.0` |
| `audio_asr_16k_wav` | WAV | disabled | PCM `s16le` 16 kHz Mono (ASR/Whisper) | none |

---

## 3. Preflight Compatibility Rules (`validate --workflow ... --preset ...`)

- **SDR Workflow → HDR Export**: Exporting `youtube_4k_hdr10` or `mobile_hdr_hlg` from `sdr_rec709` / `short_video_vertical` emits a **warning** (highlights clipped in SDR working space). Switch `--workflow` to `hdr_bt2020` or `aces_2_0_cinema`.
- **Platform-Locked Presets**: `alpha_apple_hevc` is **error** on Linux/Windows; use `alpha_webm_vp9` or `master_prores_4444_alpha` for cross-platform transparent exports.
- **Aspect Ratio Mismatch**: Explicit `--width`/`--height` differing >1% from draft `canvas` aspect ratio triggers `video.aspect_ratio_mismatch` warning.
- **Commercial Non-GPL Builds** (`allow_gpl_codecs: false` in `yacut doctor --json`): Hardware encoders (VideoToolbox / NVENC / QSV / AMF / MediaFoundation / VA-API) are used automatically; if no hardware encoder exists, prefer `web_modern_av1` or `proxy_prores` (or `libopenh264` if compiled into FFmpeg).

---

## 4. Official `.yafx` Effect & Transition Packages

Declare `.yafx` files in top-level `assets{}` (relative POSIX path) and bind parameters in `params.effects.<instance_id>.args`.

### Built-In Transition
- **`"cross_dissolve"`**: No asset file required (`"asset": "cross_dissolve"` or omit `asset`). Standard linear cross-fade.

### Official `.yafx` Transitions (`tracks[].transitions[]`)
> Transition keyframe `t` uses **normalized progress `[0.0, 1.0]`**.

| Package File | Package ID | Notes | Parameters (`name`: `type`, default, `[min, max]`) |
| :--- | :--- | :--- | :--- |
| `burn_wipe.yafx` | `com.yacut.transition.burn_wipe` | Direct uniform burn-edge wipe | `intensity`: `f64` (`0.8`, `[0, 2]`), `edge_width`: `f64` (`0.08`, `[0, 0.5]`), `edge_color`: `rgba` (`[1.0, 0.45, 0.1, 1.0]`) |
| `burn_wipe_lua.yafx` | `com.yacut.transition.burn_wipe_lua` | Lua 5.4 procedural curve burn wipe | `intensity`: `f64` (`1.0`, `[0, 2]`), `edge_color`: `rgba` (`[1.0, 0.45, 0.1, 1.0]`) |
| `glow_burn_wipe.yafx` | `com.yacut.transition.glow_burn_wipe` | Multi-pass bloom + Lua burn wipe | `intensity`: `f64` (`1.0`, `[0, 2]`), `glow`: `f64` (`1.2`, `[0, 3]`), `blur_passes`: `i64` (`2`, `[1, 4]`), `edge_color`: `rgba` (`[1.0, 0.45, 0.1, 1.0]`) |

### Official `.yafx` Clip Filters (`tracks[].clips[].effects[]`)
> Clip filter keyframe `t` uses **clip-local ms** (or normalized progress `[0.0, 1.0]` on `text` partial-span effects; verify via `inspect-video`).

| Package File | Package ID | Notes | Parameters (`name`: `type`, default, `[min, max]`) |
| :--- | :--- | :--- | :--- |
| `retro_prism.yafx` | `com.yacut.filter.retro_prism` | Chromatic prism + vignette + warm/cool tint (video or whole text) | `strength`: `f64` (`0.8`, `[0, 2]`), `vignette`: `f64` (`0.45`, `[0, 1]`), `tint_color`: `rgba` (`[1.0, 0.85, 0.72, 1.0]`) |
| `text_neon_fire.yafx` | `com.yacut.filter.text_neon_fire` | Neon glow/fire halo with `bounds_padding: 28px` (ideal for partial-span `[start, end)` on `text` clips) | `intensity`: `f64` (`1.45`, `[0, 3]`), `radius`: `f64` (`15.0`, `[1, 32]`), `shimmer_speed`: `f64` (`2.4`, `[0, 10]`), `glow_color`: `rgba` (`[1.0, 0.38, 0.08, 1.0]`) |
