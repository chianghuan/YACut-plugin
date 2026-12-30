# YACut Presets & Official `.yafx` Effects Reference

Run `yacut presets --json` (Step 1) for exact bitrates, codecs, and resolutions. This reference covers **selection rules, gotchas, preflight checks, and `.yafx` parameters**.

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

**Key Gotchas**:
- **Short-edge auto-scaling**: Platform presets (`youtube_*`, `bilibili_*`) align the **short edge** to your draft `canvas` aspect ratio automatically (no unwanted letterboxing); `tiktok_1080p_vertical` locks 1080×1920.
- **Timeline FPS inheritance**: Draft v1 `canvas` has **no** `canvas.fps` field (`UNKNOWN_FIELD`). Presets without a locked FPS (`youtube_1080p_sdr`, `web_compat_h264`, `master_prores_*`, etc.) inherit `--workflow` timeline FPS (default `30`, or `23.976` for `aces_2_0_cinema`), not clip source FPS—override with `yacut export --fps <N>`.
- **Loudness**: `-14 LUFS` requires a platform preset (`youtube_*`, `tiktok_*`, `bilibili_*`, `mobile_hdr_hlg`); `web_compat_h264` and `web_modern_av1` do not loudness-normalize.

---

## 3. Preflight Compatibility Rules (`validate --workflow ... --preset ...`)

- **SDR Workflow → HDR Export**: Exporting `youtube_4k_hdr10` / `mobile_hdr_hlg` from `sdr_rec709` / `short_video_vertical` emits a **warning** (highlights clipped). Use `hdr_bt2020` or `aces_2_0_cinema`.
- **Platform-Locked Presets**: `alpha_apple_hevc` is **error** on Linux/Windows; use `alpha_webm_vp9` or `master_prores_4444_alpha`.
- **Aspect Ratio Mismatch**: Explicit `--width`/`--height` differing >1% from draft `canvas` emits `video.aspect_ratio_mismatch`.
- **Non-GPL Builds** (`allow_gpl_codecs: false` in `doctor --json`): Hardware encoders (VideoToolbox/NVENC/QSV/AMF/MediaFoundation/VA-API) run automatically; without hardware encoding, prefer `web_modern_av1` or `proxy_prores`.

---

## 4. `.yafx` Effect & Transition Packages (Official & Custom)

Declare `.yafx` archives or unpacked bare directories in top-level `assets{}` and bind args in `params.effects.<instance_id>.args`.

### Official External `.yafx` Transitions (`tracks[].transitions[]`)
> Keyframe `t` uses **normalized progress `[0.0, 1.0]`**. No hardcoded built-in transitions exist; omitted/unavailable `asset` falls back cleanly to a hard cut (`progress < 0.5 ? A : B`).

| Package File | Package ID | Notes | Parameters (`name`: `type`, default, `[min, max]`) |
| :--- | :--- | :--- | :--- |
| `cross_dissolve.yafx` | `com.yacut.transition.cross_dissolve` | Premultiplied optical dissolve (linear to S-curve) | `curve`: `f64` (`0.0` linear → `1.0` S-curve, `[0, 1]`) |
| `burn_wipe.yafx` | `com.yacut.transition.burn_wipe` | Direct uniform burn-edge wipe | `intensity`: `f64` (`0.8`, `[0, 2]`), `edge_width`: `f64` (`0.08`, `[0, 0.5]`), `edge_color`: `rgba` (`[1.0, 0.45, 0.1, 1.0]`) |
| `burn_wipe_lua.yafx` | `com.yacut.transition.burn_wipe_lua` | Lua 5.4 procedural curve burn wipe | `intensity`: `f64` (`1.0`, `[0, 2]`), `edge_color`: `rgba` (`[1.0, 0.45, 0.1, 1.0]`) |
| `glow_burn_wipe.yafx` | `com.yacut.transition.glow_burn_wipe` | Multi-pass bloom + Lua burn wipe | `intensity`: `f64` (`1.0`, `[0, 2]`), `glow`: `f64` (`1.2`, `[0, 3]`), `blur_passes`: `i64` (`2`, `[1, 4]`), `edge_color`: `rgba` (`[1.0, 0.45, 0.1, 1.0]`) |

### Official `.yafx` Clip Filters (`tracks[].clips[].effects[]`)
> **All** clip filter keyframes (whole-clip and `text` partial-span `[start, end)`) evaluate `t` in **clip-local ms** (`0` to `clip_duration_ms`).

| Package File | Package ID | Notes | Parameters (`name`: `type`, default, `[min, max]`) |
| :--- | :--- | :--- | :--- |
| `retro_prism.yafx` | `com.yacut.filter.retro_prism` | Chromatic prism + vignette + tint (video or whole text) | `strength`: `f64` (`0.8`, `[0, 2]`), `vignette`: `f64` (`0.45`, `[0, 1]`), `tint_color`: `rgba` (`[1.0, 0.85, 0.72, 1.0]`) |
| `text_neon_fire.yafx` | `com.yacut.filter.text_neon_fire` | Neon glow/fire halo (`bounds_padding: 28px`; ideal for `text` `[start, end)` spans) | `intensity`: `f64` (`1.45`, `[0, 3]`), `radius`: `f64` (`15.0`, `[1, 32]`), `shimmer_speed`: `f64` (`2.4`, `[0, 10]`), `glow_color`: `rgba` (`[1.0, 0.38, 0.08, 1.0]`) |

### Zero-External-Tool Custom `.yafx` Authoring
YACut embeds **glslang + SPIRV-Cross + Lua 5.4 + Skia**—no external compilers or Python scripts needed:
1. Create a bare directory inside `--resource-root` with `package.json` (or `manifest.json`; `"kind": "transition" | "filter" | "generator"`, referenced in Draft v1 clips as `"type": "graphic"` for generators) + plaintext `.frag` (Full GLSL 450 or Body-Only `effect_main`) and/or `.lua`.
2. Validate & inspect reflection: `yacut effect check <dir|.yafx|.frag> --json`.
3. Reference the bare directory directly in `draft.json` `assets{}` (auto hot-reload via `FsStamp -> SHA-256`), and optionally pack via `yacut effect pack <src_dir> -o <out.yafx> [--mode precompiled|source] --json`.

See **[references/lua-vector-and-shaders.md](lua-vector-and-shaders.md)** for the full manifest schema, GLSL contract, Lua 5.4 4-module DSL, procedural SkSL/Perlin/HDR brushes, `CanvasPass`, and multi-outlet `outputs[]` / `exports{}` specs.
