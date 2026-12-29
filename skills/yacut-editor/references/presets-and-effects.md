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
>
> **Timeline FPS inheritance**: Draft v1 `canvas` has **no** `canvas.fps` field (`UNKNOWN_FIELD`). Presets without a locked FPS (`youtube_1080p_sdr`, `youtube_4k_sdr`, `web_compat_h264`, `master_prores_422_hq`, etc.) inherit the **editor timeline FPS** (`--workflow`, default `30 fps`, or `23.976 fps` for `aces_2_0_cinema`), not individual clip source FPS; pass `--fps <N>` explicitly (or select FPS in Review Deck) to override.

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
> `master_prores_422_hq` and `master_prores_4444_alpha` default to `subtitle.mode = none` + `sidecar_format = srt` (clean master video + sidecar `.srt` subtitle file).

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
| `audio_master_wav` | WAV | disabled (`subtitle.mode = none` + `sidecar_format = srt`) | PCM `f32le` 48 kHz Stereo | none |
| `audio_podcast_m4a` | M4A | disabled | AAC-LC 48 kHz Stereo 192 kbps | `-16.0` |
| `audio_asr_16k_wav` | WAV | disabled | PCM `s16le` 16 kHz Mono (ASR/Whisper) | none |

---

## 3. Preflight Compatibility Rules (`validate --workflow ... --preset ...`)

- **SDR Workflow → HDR Export**: Exporting `youtube_4k_hdr10` or `mobile_hdr_hlg` from `sdr_rec709` / `short_video_vertical` emits a **warning** (highlights clipped in SDR working space). Switch `--workflow` to `hdr_bt2020` or `aces_2_0_cinema`.
- **Platform-Locked Presets**: `alpha_apple_hevc` is **error** on Linux/Windows; use `alpha_webm_vp9` or `master_prores_4444_alpha` for cross-platform transparent exports.
- **Aspect Ratio Mismatch**: Explicit `--width`/`--height` differing >1% from draft `canvas` aspect ratio triggers `video.aspect_ratio_mismatch` warning.
- **Commercial Non-GPL Builds** (`allow_gpl_codecs: false` in `yacut doctor --json`): Hardware encoders (VideoToolbox / NVENC / QSV / AMF / MediaFoundation / VA-API) are used automatically; if no hardware encoder exists, prefer `web_modern_av1` or `proxy_prores` (or `libopenh264` if compiled into FFmpeg).

---

## 4. `.yafx` Effect & Transition Packages (Official & Dynamic On-Demand)

Every transition and clip filter in YACut (including `cross_dissolve.yafx`) runs through the declarative `.yafx` GPU shader pipeline. Declare file-backed `.yafx` archives (or unpacked `.yafx` directories) in top-level `assets{}` (relative POSIX path) and bind parameters in `params.effects.<instance_id>.args`.

### Official External `.yafx` Transitions (`tracks[].transitions[]`)
> Transition keyframe `t` uses **normalized progress `[0.0, 1.0]`**. The engine contains **no** hardcoded built-in transitions: declare every `.yafx` transition package (including `cross_dissolve.yafx`) in top-level `assets{}` (or register its `package_id` in `EffectPackageRegistry`). If `asset` is omitted or unavailable, YACut falls back directly to a clean **hard cut** (`progress < 0.5 ? A : B`).

| Package File | Package ID | Notes | Parameters (`name`: `type`, default, `[min, max]`) |
| :--- | :--- | :--- | :--- |
| `cross_dissolve.yafx` | `com.yacut.transition.cross_dissolve` | Premultiplied optical dissolve (linear to smoothstep S-curve) | `curve`: `f64` (`0.0` linear → `1.0` S-curve, `[0, 1]`) |
| `burn_wipe.yafx` | `com.yacut.transition.burn_wipe` | Direct uniform burn-edge wipe | `intensity`: `f64` (`0.8`, `[0, 2]`), `edge_width`: `f64` (`0.08`, `[0, 0.5]`), `edge_color`: `rgba` (`[1.0, 0.45, 0.1, 1.0]`) |
| `burn_wipe_lua.yafx` | `com.yacut.transition.burn_wipe_lua` | Lua 5.4 procedural curve burn wipe | `intensity`: `f64` (`1.0`, `[0, 2]`), `edge_color`: `rgba` (`[1.0, 0.45, 0.1, 1.0]`) |
| `glow_burn_wipe.yafx` | `com.yacut.transition.glow_burn_wipe` | Multi-pass bloom + Lua burn wipe | `intensity`: `f64` (`1.0`, `[0, 2]`), `glow`: `f64` (`1.2`, `[0, 3]`), `blur_passes`: `i64` (`2`, `[1, 4]`), `edge_color`: `rgba` (`[1.0, 0.45, 0.1, 1.0]`) |

### Official `.yafx` Clip Filters (`tracks[].clips[].effects[]`)
> **All** clip filter keyframes (both whole-clip filters and `text` partial-span `[start, end)` filters) evaluate `t` in **clip-local integer/float ms** (`0` = clip start to `clip_duration_ms`)—**never** normalized `[0.0, 1.0]` (which applies only to `tracks[].transitions[]`).

| Package File | Package ID | Notes | Parameters (`name`: `type`, default, `[min, max]`) |
| :--- | :--- | :--- | :--- |
| `retro_prism.yafx` | `com.yacut.filter.retro_prism` | Chromatic prism + vignette + warm/cool tint (video or whole text) | `strength`: `f64` (`0.8`, `[0, 2]`), `vignette`: `f64` (`0.45`, `[0, 1]`), `tint_color`: `rgba` (`[1.0, 0.85, 0.72, 1.0]`) |
| `text_neon_fire.yafx` | `com.yacut.filter.text_neon_fire` | Neon glow/fire halo with `bounds_padding: 28px` (ideal for partial-span `[start, end)` on `text` clips) | `intensity`: `f64` (`1.45`, `[0, 3]`), `radius`: `f64` (`15.0`, `[1, 32]`), `shimmer_speed`: `f64` (`2.4`, `[0, 10]`), `glow_color`: `rgba` (`[1.0, 0.38, 0.08, 1.0]`) |

### Dynamic On-Demand `.yafx` Transition / Filter Authoring
Transitions and filters are **not** restricted to the packages above. Whenever a cut or visual accent calls for a bespoke shader (e.g., directional whip/motion wipe, luma/exposure flash, soft bokeh dissolve, iris/shutter reveal, prism split, custom glow) and `glslangValidator` + `spirv-val` + `spirv-cross` are on `PATH`, author and pack a custom `.yafx` package on demand following these exact `pack_yafx.py` contracts:

1. **`<pkg_dir>/package.json` Schema (All Mandatory Fields)**:
   - **Top-level required**: `"schema_version": 1`, non-empty `"id"` (e.g. `"com.custom.transition.whip_wipe"`), non-empty `"version"` (`"1.0.0"`), and `"kind"` (`"transition"` | `"filter"` | `"generator"`).
   - **Optional `"bounds_padding"`** (clip/text filters that expand pixels outside glyph/frame bounds, e.g. glow/drop-shadow, in `[0, 2048]` canvas px): uniform number `28.0` or `{"top": 28, "right": 28, "bottom": 28, "left": 28}`.
   - **`"params"` array**: Each parameter **must** declare `"name"`, `"type"` (`"f64"` | `"i64"` | `"bool"` | `"vec2"` | `"vec3"` | `"vec4"` | `"rgba"` | `"string"`), and **`"default"`** (plus optional `"min"`, `"max"`, `"animatable": true`).
   - **`"textures"` array (Multi-Input Support — up to 8 slots per pass, `binding` in `1..8`)**:
     - Each entry requires `"binding"` (`1..8`; `0` is reserved for the UBO), `"name"` (**must match the GLSL `uniform sampler2D` identifier 1-to-1**), `"source"`, and optional `"filter"` (`"linear"` | `"nearest"`) & `"address"` (`"clamp"` | `"repeat"` | `"mirrored_repeat"`).
     - **5 supported `"source"` types**:
       - `"input_a"`: primary timeline frame (outgoing clip A in a transition, or the host clip in a clip filter).
       - `"input_b"`: secondary timeline frame (**valid in `kind: "transition"` only** — incoming clip B; clip filters attached to a single clip have only `input_a` from the timeline, plus arbitrary `package_asset` / multi-pass `rt_*` / `builtin` textures).
       - `"package_asset"`: static image bundled inside `<pkg_dir>/` (e.g. `"path": "assets/noise.png"`, `"color_mode": "data"` for raw masks/noise/LUTs or `"working_color"` for color overlays).
       - `"prev_pass"` / `"builtin"` (`"path": "builtin:black" | "builtin:white" | "builtin:transparent"`): multi-pass ping-pong and fallback slots.
   - **Single-pass vs. multi-pass shaders**: Omit `"entry_shader"` to default to `"shaders/main.frag"` (single pass), or declare `"shaders": { "blur_h": "shaders/blur_h.frag", "combine": { "glsl": "shaders/combine.frag", "textures": [...] } }` for multi-pass pipelines.

2. **GLSL 450 & SPIR-V 1.3 Mobile-Safe Shader Contract (`shaders/*.frag`)**:
   - **Header & Varying I/O**: `#version 450` with entry point `void main()`. The engine drives a built-in fullscreen triangle providing **only one vertex varying input** `layout(location = 0) in vec2 v_uv;` (**UV origin `(0, 0)` is top-left, `(1, 1)` is bottom-right** — do not flip Y) and **one color attachment output** `layout(location = 0) out vec4 out_color;`.
   - **Color & Alpha Space**: Both sampled timeline textures (`u_tex_a`, `u_tex_b`) and `out_color` use **linear-light premultiplied RGBA** (`rgb` is already multiplied by `a`; `color_rgba` params are auto-converted from UI sRGB to linear RGB by the engine).
   - **UBO & Uniform Naming (`set = 0, binding = 0, std140`, `<= 16 KB`)**:
     - **System uniforms (exact 4 names only — do NOT invent `u_time` or `iTime`)**: `float u_progress;` (`[0, 1]`), `float u_duration_sec;`, `vec2 u_resolution;`, `float u_aspect;`.
     - **Scriptless auto-mapping**: Without a Lua script, every non-system UBO field **must** be named `<param>` or `u_<param>` matching an entry in `params[]` (or mapped explicitly via `"uniform_map": { "u_field": "param_name" }`).
   - **Mobile-Safe SPIR-V Gate**: Texture bindings must use `layout(set = 0, binding = 1..8) uniform sampler2D ...;`. Do **not** use `double`/`float64`, `int64`, dynamic array indexing of samplers, or any `OpExtension`.

   Minimal single-pass transition example (`package.json` + `shaders/main.frag`):
   ```json
   {
     "schema_version": 1,
     "id": "com.custom.transition.directional_whip",
     "version": "1.0.0",
     "kind": "transition",
     "params": [
       { "name": "blur_strength", "type": "f64", "default": 0.6, "min": 0.0, "max": 2.0 }
     ],
     "textures": [
       { "binding": 1, "name": "u_tex_a", "source": "input_a", "filter": "linear", "address": "clamp" },
       { "binding": 2, "name": "u_tex_b", "source": "input_b", "filter": "linear", "address": "clamp" }
     ]
   }
   ```
   ```glsl
   #version 450
   layout(location = 0) in vec2 v_uv;
   layout(location = 0) out vec4 out_color;
   layout(set = 0, binding = 0, std140) uniform Params {
     float u_progress;
     float u_blur_strength;
   };
   layout(set = 0, binding = 1) uniform sampler2D u_tex_a;
   layout(set = 0, binding = 2) uniform sampler2D u_tex_b;
   void main() {
     float s = u_progress * u_progress * (3.0 - 2.0 * u_progress);
     vec2 uv_a = clamp(v_uv + vec2(s, 0.0), vec2(0.0), vec2(1.0));
     vec2 uv_b = clamp(v_uv - vec2(1.0 - s, 0.0), vec2(0.0), vec2(1.0));
     out_color = mix(texture(u_tex_a, uv_a), texture(u_tex_b, uv_b), s);
   }
   ```

3. **Optional Lua 5.4 Derived Curves & Multi-Pass Orchestration (`scripts/eval.lua`)**:
   - Declare `"script": { "engine": "lua54", "entry": "scripts/eval.lua", "function": "eval" }` in `package.json`.
   - Implement pure deterministic `function eval(sys, params)` (`sys` fields: `progress`, `duration_sec`, `width`, `height`, `aspect`; sandbox limits: `<= 10,000` instructions, `<= 2 MiB` RAM, pure `math`/`table`/bounded `string` only — no `io`/`os`/`require`/`math.random`/`string.gsub`):
     - **Single-pass return**: `return { u_derived_a = ..., u_derived_b = ... }`.
     - **Multi-pass return (`<= 16` passes)**: `return { passes = { { shader = "blur_h", scale = 0.5, inputs = { u_src = "input_a" }, output = "rt_ping", uniforms = { ... } }, { shader = "combine", inputs = { u_tex_a = "input_a", u_tex_b = "input_b", u_glow = "rt_ping", u_mask = "pkg:assets/noise.png" }, output = "final", uniforms = { ... } } } }` (intermediate `scale` in `[0.0625, 1.0]`; only the final pass uses `output = "final"`).

4. **Compile, Pack & Verify**:
   ```bash
   python3 <YACut-cli>/tools/pack_yafx.py <pkg_dir> -o work/effects/<custom_name>.yafx
   ```
   Reference `"fx_custom": "work/effects/<custom_name>.yafx"` in `draft.json` `assets{}` and inspect midpoint frames with `yacut inspect-video` in Step 6.
