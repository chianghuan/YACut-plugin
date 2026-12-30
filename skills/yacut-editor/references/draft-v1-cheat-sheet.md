# YACut Draft v1 Cheat Sheet

Quick reference for authoring and repairing YACut Draft v1 JSON. Aligned with `draft.v1.schema.json` and `yacut validate --json`.

---

## 1. L3 / L2 / L1 Hot-Reload Layers

| Layer | JSON Section | Runtime Cost | What Belongs Here |
| :---: | :--- | :--- | :--- |
| **L3** | `canvas`, `assets` | 10–100 ms (re-open files / bake IDT LUT) | Canvas dimensions, asset paths (including unpacked bare effect dirs with auto `FsStamp -> SHA-256` hot-reload), `idt` 3D LUTs, `color_override`, fonts, external subtitles |
| **L2** | `tracks[]` (`clips[]`, `effects[]`, `transitions[]`, `matte`) | 0.1–1 ms (recompile timeline, keep warm decoders) | Cut points, `speed`, `reversed`, `preserve_pitch`, `has_audio`, `graphic`/`adjustment` clips, `tracks[].matte` / `guide` / `adjustment`, adding/removing `.yafx` effects & transitions |
| **L1** | `params` (`tracks`, `clips`, `effects`) | < 0.05 ms (atomic hot update) | `x`/`y`/`scale`/`rotation`/`opacity`/`crop_*`/`flip_*`/`blend_mode`, `sizing_mode`, `vector_style`, `graphic` `args` (incl. `"type": "json"`), `volume`/`mute`/`fade_in`/`fade_out`, `text_style`, `bypass`, effect `args`, keyframes |

> When iterating on look, framing, volume, or animation after the initial draft, patch **only L1 `params`**. Setting a `params` field to `null` resets it to its default.

---

## 2. Top-Level Structure & Canvas

```json
{
  "version": 1,
  "canvas": { "width": 1920, "height": 1080 },
  "assets": {},
  "tracks": [],
  "params": {}
}
```

- **`canvas`** (required, L3) — two forms (explicit pixels take precedence if both present):
  - Explicit pixels: `{ "width": 1920, "height": 1080 }` (positive integers; even dimensions recommended).
  - Semantic preset: `{ "preset": "1080p", "aspect": "9:16" }`.
    - Valid `preset`: `"480p"`, `"720p"`, `"1080p"`, `"1440p"` (`"2k"`), `"2160p"` (`"4k"`).
    - Valid `aspect`: `"W:H"` positive ratio string (default `"16:9"`, e.g. `"9:16"`, `"1:1"`, `"4:3"`, `"2.39:1"`).

---

## 3. Assets (`assets.<asset_id>`)

Draft v1 is **100% pure path-based** (no inline GLSL/Lua/SVG inside `draft.json`). Values may be a **relative POSIX path string** shorthand (`"a1": "media/clip.mp4"`, `"gen1": "effects/callout"`) or an **object**:

| Field | Type | Default | Allowed Values / Notes |
| :--- | :--- | :--- | :--- |
| `path` | `string` (required) | — | Relative POSIX path from `--resource-root`. **No leading `/`, no `\`, no drive letters (`C:`)**. For `kind: "media"`, accepts media files (`../` allowed), `.svg`/`.lot` vector files, `.yafx` archives, and **unpacked bare effect directories** (must reside inside `--resource-root` with no `..`/symlink escape, contain `manifest.json` or `package.json`, and auto hot-reload via `FsStamp -> reload_from_path() -> SHA-256`). `font` / `subtitle` must point to regular files. |
| `kind` | `string` | `"media"` | `"media"` (video/audio/image/vector/`.yafx`/bare effect dir), `"font"`, `"subtitle"` |
| `font_family` | `string` | `null` | Optional logical family name (`kind: "font"`) |
| `face_index` | `integer` | `0` | Sub-face index inside `.ttc`/`.otc` (`kind: "font"`) |
| `license_ack` | `boolean` | `false` | Acknowledge commercial font license (`kind: "font"`, suppresses `font_license_warning`) |
| `language` | `string` | `null` | BCP-47 tag (e.g. `"en"`, `"zh-Hans"`, `"ja"`) for `kind: "subtitle"` |
| `idt` | `object` | `null` | `{ "lut": "luts/x.cube", "output_transfer": "...", "output_primaries": "..." }` |
| `color_override` | `object` | `null` | `{ "primaries": "...", "transfer": "...", "matrix": "...", "range": "..." }` |

Color tag enums:
- `primaries` / `output_primaries`: `"bt709"`, `"rec709"`, `"bt601"`, `"display_p3"`, `"p3"`, `"bt2020"`, `"rec2020"`, `"aces_ap0"`, `"aces_ap1"`, `"acescg"`
- `transfer` / `output_transfer`: `"linear"`, `"bt709"`, `"rec709"`, `"bt1886"`, `"sdr"`, `"srgb"`, `"pq"`, `"hlg"`
- `matrix`: `"bt709"`, `"rec709"`, `"bt601"`, `"bt2020"`, `"bt2020_ncl"`, `"identity"`, `"rgb"`
- `range`: `"limited"` (`"tv"`, `"video"`), `"full"` (`"pc"`)

---

## 4. Tracks, Clips & Transitions (`tracks[]`)

Tracks are composited bottom-to-top in array order (or explicitly by `clip.layer`).

### Track Fields
- `id` (required, unique across draft)
- `kind` (required): `"video"`, `"audio"`, or `"subtitle"`
- `clips`: `array<Clip>` (default `[]`)
- `transitions`: `array<Transition>` (`video` tracks only)
- `matte` (`video` tracks only, default `null`): cross-track or multi-outlet matte binding (acyclic; cycle triggers `MATTE_DEPENDENCY_CYCLE`):
  - Track reference: `{ "track": "<video_track_id>", "mode"?: "alpha" | "inv_alpha" | "luma" | "inv_luma", "port"?: int | string }`
  - Direct effect multi-outlet reference: `{ "from_effect": "<clip_effect_id>", "port"?: int | string, "mode"?: "alpha" | "inv_alpha" | "luma" | "inv_luma" }` (`track` and `from_effect` are mutually exclusive; `mode` defaults to `"alpha"`, `port` accepts a port name string or 0-based integer index, default `0`, e.g. `"port": "mask"`).
  - **Hard exclusions**: `matte` cannot be attached to an `adjustment: true` track, cannot reference an `adjustment: true` track or an effect on one, and cannot self-reference.
- `guide` (`video` tracks only, `bool`, default `false`): when `true`, track acts purely as a hidden matte source and is not composited directly. Mutually exclusive with `adjustment`.
- `adjustment` (`video` tracks only, `bool`, default `false`): when `true`, composites and grades all layers below it using `effects[]`. If `clips[]` is omitted, the compiler auto-generates a full-timeline `__track_adjustment__` layer; add `"type": "adjustment"` clips to scope effects to `[start, end)` intervals. Mutually exclusive with `guide`.
- `effects`: `array<TrackEffect>` (`{ "id": string, "asset": string, "kind"?: "filter" }`, valid on `adjustment: true` video tracks only).
- Subtitle-track optional fields: `asset` (references `kind: "subtitle"` asset), `language`, `default` (at most one track may set `default: true`, else `MULTIPLE_DEFAULT_SUBTITLE_TRACKS`), `forced`, `sdh`, `offset_ms` (signed integer ms — shifts external subtitle cues earlier/later for timeline alignment), `source_in_ms` (non-negative integer ms — trims leading external cues).
- *(Tip: `yacut extract-audio draft.json --resource-root . -o out.wav` also accepts a multi-track `draft.json` directly.)*

### Clip Fields
| Field | Required For | Default | Notes |
| :--- | :--- | :--- | :--- |
| `id` | All | — | Unique within track (recommended unique across draft) |
| `type` | All | — | `video` track: `"video"` \| `"image"` \| `"text"` \| `"graphic"` \| `"adjustment"` (on `adjustment: true` track); `audio` track: `"audio"`; `subtitle` track: `"text"` |
| `asset` | `video`, `audio`, `image`, `graphic` | omit on `text`/`adjustment` | Must match a key in top-level `assets{}` (`graphic` accepts `.svg`, `.lot`/`.json`, `.yafx` with manifest `"kind": "generator"`, bare effect dir, or registered `package_id`; legacy `"image"` `.svg` and `"video"` `.json` remain supported) |
| `layer` | No | track index (`0` for audio) | Compositing z-order (`uint32`) |
| `timeline` | All | — | `{ "start": int >= 0, "end": int > start }` — half-open `[start, end)` in **timeline ms** |
| `source` | `video`, `audio` | omit on `image`/`text`/`graphic`/`adjustment` | `{ "in": int >= 0 }` — **omit `source.out`**; end is auto-derived as `in + (end - start) * speed`. Optional on `graphic` (e.g., Lottie seek/speed). |
| `speed` | No | `1.0` | `> 0.0` (recommended `[0.25, 4.0]`; outside emits warning) |
| `reversed` | No | `false` | Reverse playback (`video`/`audio`/Lottie `graphic`) |
| `preserve_pitch` | No | `true` | WSOLA pitch preservation when `speed != 1.0` |
| `has_audio` | No | `true` | `video` clips only; set `false` to mute embedded audio (`graphic` clips are always mute) |
| `text`, `font_asset`, `font_family`, `words[]` | `text` clips | — | Text content & font binding |
| `effects[]` | No (`video` track only) | `[]` | `{ "id": string, "asset": string, "start"?: uint32, "end"?: uint32, "kind"?: "filter" }`. Supported on `video`/`image`/`text`/`graphic` clips (`graphic` also supports `transitions[]`). `start`/`end` are 0-based **UTF-32 code-point** half-open indices `[start, end)` valid **only on `text` clips**; omit `start`/`end` for whole-clip `.yafx`. |

### Transition Fields (`video` tracks only)
> No hardcoded built-in transitions exist—omitted or unavailable `asset` falls back cleanly to a hard cut. Inspect any existing project `.yafx` or bare effect directory's real parameters via `yacut effect check <path> --json`.

| Field | Required | Default | Notes |
| :--- | :---: | :--- | :--- |
| `id` | Yes | — | Unique transition ID (bind args in `params.effects[id]`) |
| `from_clip`, `to_clip` | Yes | — | Same-track clip IDs; must be adjacent (`from.end == to.start`) and `from_clip != to_clip` |
| `duration` | Yes | — | Overlap duration in ms (`>= 1`) |
| `asset` | No | `null` | Key in `assets{}` pointing to an external `.yafx` package (e.g. `cross_dissolve.yafx` or dynamically generated `.yafx`) or a registered logical `package_id`; omitted/missing falls back directly to a hard cut |
| `layout` | No | `"handle"` | `"handle"` (borrows source handle, total duration unchanged) or `"ripple"` (shifts subsequent clips left) |
| `alignment` | No | `0.5` | Cut-point ratio `[0.0, 1.0]` inside transition window (`handle` mode) |
| `overflow` | No | `"freeze_edge"` | `"freeze_edge"` \| `"transparent"` \| `"loop"` when handle exceeds source bounds |

---

## 5. Hot-Reload Parameters (`params`)

### `params.tracks.<track_id>`
- `volume` (`AnimDouble`, default `1.0`, `>= 0.0`), `mute` (`bool`, default `false`)
- Subtitle tracks: `text_style`, `subtitle_position` (`anchor_preset`, `margin_x` / `margin_y` in **`[0.0, 0.49]`** hard range, `offset_x`, `offset_y`)

### `params.clips.<track_id/clip_id | clip_id>`
Scoped key `"track_id/clip_id"` takes priority over flat `"clip_id"`. Applies to `video`, `image`, `graphic`, `audio`, and `video`-track `text` clips:
- **Geometry**: `x`, `y` (normalized canvas offset), `scale` (uniform shorthand), `scale_x`, `scale_y`, `rotation` (clockwise degrees), `anchor_x`, `anchor_y` (default `0.5`), `flip_x`, `flip_y` (`bool`).
  - **Unified center-anchor scaling**: `scale`, `flip_*`, and `rotation` all pivot around `(anchor_x, anchor_y)` (default `(0.5, 0.5)` center of the fitted rect) on `video`, `image`, `graphic`, and `text` clips alike. Setting `scale: 1.12` (or `1.78` cover crop) with `x: 0.0, y: 0.0` keeps the frame centered automatically; for corner PiP (`scale = s < 1`), offset from center (`x = ±(0.5 - s * 0.5 - margin)`) or set `anchor_x: 0.0, anchor_y: 0.0`.
- **Appearance**: `opacity` (`[0.0, 1.0]`), `crop_left`, `crop_right`, `crop_top`, `crop_bottom` (`[0.0, 1.0)`, opposite pairs must sum `< 1.0`), `blend_mode` (`"normal"`/`"source_over"`, `"add"`, `"multiply"`, `"screen"`, `"overlay"`, `"soft_light"`), `sizing_mode` (`"native_size"` | `"fit_canvas"` | `null`; when omitted/`null`, defaults to `"native_size"` for `.svg`/`.lot` and `graphic` packages declaring `manifest.view_box`, else `"fit_canvas"`)
- **Vector Style (`graphic` / vector clips, L1 only)**: `vector_style` — declarative SVG trim-path (`trim_start`, `trim_end`, `trim_offset` as `AnimDouble`) plus `global` and per-element `overrides["#id"]` (or direct `"#id"` keys) supporting `fill`, `stroke` (`#RRGGBB[AA]` / `[r,g,b,a]` / `rgba` keyframes), `stroke_width`, `opacity` (`AnimDouble`), and `visible` (`bool`).
- **Graphic Args (`graphic` clips, L1 only)**: `args` — map of named graphic arguments supporting all 9 `AnimValue` types (clip-local ms keyframes) **plus** non-animatable structured JSON data via `{"type": "json", "value": <any_json>}` (or raw JSON object/array; lossless round-trip, keyframes forbidden).
- **Audio** (`video` and `audio` clips; non-`image` / non-`graphic`): `volume` (`>= 0.0`, **linear amplitude multiplier**: `1.0 = 0 dB`, `0.50 ≈ -6 dB`, `0.25 ≈ -12 dB`, `0.125 ≈ -18 dB`, `0.05 ≈ -26 dB`; author BGM ducking with clip-local ms `keyframes`), `mute` (`bool`), `fade_in`, `fade_out` (integer ms `>= 0`)
- **Text (`text` clips & subtitle tracks)**: `text_style` (colors use `#RRGGBBAA` hex strings):
  - **Typography & Layout**: `text` (L1 hot-override copy without L2 recompile), `font_asset`, `font_family`, `font_size`, `font_weight` (`100–900`), `italic`, `underline`, `strikethrough`, `color`, `stroke_color`, `stroke_width`, `shadow_*`, `background_color`, `background_mode`, `background_radius`, `background_padding` (or `background_padding_x`/`_y`), `align`, `line_height`, `letter_spacing`, `direction`, `writing_mode`, `box_width` / `box_height` (`[0, 1]` normalized auto-wrap box), `wrap_mode` (`"auto_wrap"|"no_wrap"`), `max_lines`, `overflow` (`"visible"|"clip"|"shrink_to_fit"`), `min_font_size` (auto-shrink on overflow), `reference_white_nits` (HDR text luminance).
  - **Rich `spans[]`** (UTF-32 `[start, end)` overrides): `color`, `font_size`, `font_size_scale`, `font_weight`, `italic`, `underline`, `strikethrough`, `font_asset`, `font_family`, `stroke_color`, `stroke_width`, `background_color`, `baseline_offset`.
  - **Declarative `animators[]`** (per-grapheme/word/line motion): `preset`, `unit` (`"grapheme"|"word"|"line"`), `order_space` (`"logical"|"visual"`), `scope` (`"text"|"line"`), `phase` (`"in"|"out"|"range"|"loop"`), `order` (`"forward"|"reverse"|"center_out"|"random"`), `easing` (**6 easings only—forbids `"handles"`**), `duration_ms`, `delay_ms`, `start_ms`, `end_ms`, `period_ms`, `overlap`, `offset_x`/`y`, `scale_x`/`y`, `rotation_deg`, `opacity`, `tracking_offset`, `color`.

### `params.effects.<effect_id | transition_id>`
- `bypass` (`bool`, default `false`)
- `args`: map of parameter name → `AnimValue` (setting a key to `null` removes it)

---

## 6. Three Coordinate Systems & Keyframe Syntax

| Target | Keyframe `t` Unit | Example Range |
| :--- | :--- | :--- |
| `tracks[].clips[].timeline.{start, end}` | **Timeline integer ms** | `0` to `30000` |
| `params.clips.*` & `params.tracks.*` & clip `params.effects.*` | **Clip-local ms** (`0` = clip start) | `0` to `clip_duration_ms` |
| Transition `params.effects.<transition_id>.args.*` | **Normalized progress `[0.0, 1.0]`** | `0.0` to `1.0` |

- **`AnimDouble`**: either a plain number (`0.85`) or `{ "keyframes": [ { "t": 0, "v": 0.0, "easing": "ease_out" }, { "t": 500, "v": 1.0 } ] }`.
- **`AnimValue`** (effect `args`): plain literal (`number`/`bool`/`string`/`[r,g,b,a]`) or `{ "type": "<type>", "value": ... }` / `{ "type": "<type>", "keyframes": [...] }`.
  - Valid `type`: `"f64"`, `"i64"`, `"bignumber"`, `"bool"`, `"vec2"`, `"vec3"`, `"vec4"`, `"rgba"`, `"string"`.
- **Easing (`easing` / `interp`, default `"linear"`)**: `"linear"`, `"hold"`, `"ease_in"`, `"ease_out"`, `"ease_in_out"`, `"bezier"` (with `"ease": [x1, y1, x2, y2]`), `"handles"` (with `"in_handle"`/`"out_handle": [dt, dv]`; note: `text_style.animators[].easing` forbids `"handles"` and allows only the first 6).
- Timestamps `t` must be **monotonically non-decreasing**.

---

## 7. Validation Error Codes & Fixes

| Code | Severity | Cause | Fix |
| :--- | :---: | :--- | :--- |
| `JSON_SYNTAX_ERROR` | error | Malformed JSON | Fix syntax at reported byte offset |
| `MISSING_CANVAS` / `MISSING_CANVAS_SIZE` | error | Missing `canvas` or dimensions/preset | Add `{"width": 1920, "height": 1080}` or `{"preset": "1080p", "aspect": "16:9"}` |
| `INVALID_CANVAS_DIMENSION` | error | Non-positive or out-of-range pixel size | Use positive even integers |
| `INVALID_CANVAS_PRESET` / `INVALID_CANVAS_ASPECT` | error | Unknown preset or malformed aspect | Use `480p`/`720p`/`1080p`/`1440p`/`2160p` and `"W:H"` |
| `DUPLICATE_TRACK_ID` / `DUPLICATE_CLIP_ID` | error | Duplicate ID | Assign unique IDs |
| `INVALID_CLIP_TYPE` | error | Clip `type` incompatible with track `kind` | `video`→`video/image/text/graphic/adjustment`; `audio`→`audio`; `subtitle`→`text` |
| `DANGLING_ASSET_REF` | error | `clip.asset` not declared in `assets{}` | Add key to `assets{}` or fix reference |
| `INVALID_ASSET_PATH` | error | Absolute path, `\`, drive letter, or `..`/symlink escape on bare effect dir | Convert to relative POSIX path inside `--resource-root` |
| `INVALID_EFFECT_DIRECTORY` | error | Asset path points to a directory lacking `manifest.json` or `package.json` | Add `manifest.json`/`package.json` to the effect directory or point to a file |
| `ASSET_FILE_NOT_FOUND` | error | File or directory missing on disk | Verify `--resource-root` and relative path spelling |
| `MATTE_DEPENDENCY_CYCLE` | error | `tracks[].matte` (`track` / `from_effect`) forms a self-loop or directed cycle | Break the cyclic matte reference between video tracks |
| `NON_ANIMATABLE_JSON_PARAM` | error | `keyframes` used inside a `"type": "json"` argument | Replace `keyframes` with static `"value"` (or a raw JSON object/array) |
| `INVALID_TIMELINE_START` / `INVALID_TIMELINE_END` | error | `start < 0` or `end <= start` | Ensure `0 <= start < end` (integer ms) |
| `INVALID_SOURCE_IN` | error | Missing or negative `source.in` | Add `"source": { "in": 0 }` on `video`/`audio` clips |
| `INVALID_SPEED` | error | `speed <= 0` or non-finite | Use positive number |
| `SPEED_OUT_OF_RECOMMENDED_RANGE` | warning | `speed < 0.25` or `speed > 4.0` | Keep within `[0.25, 4.0]` for clean WSOLA audio |
| `INVALID_CROP_HORIZONTAL` / `INVALID_CROP_VERTICAL` | error | Opposite crop sum `>= 1.0` | Ensure `left + right < 1.0` and `top + bottom < 1.0` |
| `INVALID_BLEND_MODE` | error | Unknown blend mode | Use `normal`/`source_over`/`add`/`multiply`/`screen`/`overlay`/`soft_light` |
| `KEYFRAME_TIME_DECREASING` | error | `t[i] < t[i-1]` | Sort `keyframes[]` in ascending `t` order |
| `INVALID_EASING` | error | Unknown easing name | Use `linear`/`hold`/`ease_in`/`ease_out`/`ease_in_out`/`bezier`/`handles` |
| `SPAN_EFFECTS_NOT_ALLOWED_IN_L1` | error | `.yafx` effect placed inside L1 `spans[]` | Move to L2 `clip.effects[]` with `[start, end)` UTF-32 indices |
| `INVALID_EFFECT_SPAN` | error | `start`/`end` on non-text clip or `end <= start` | Use `0 <= start < end` on `text` clips only |
| `UNKNOWN_FIELD` | error | Unknown or misplaced Draft v1 field (e.g. `canvas.fps`, L2 `clip.volume`/`scale`) | Move L1 params to `/params/clips/<id>/...` (pass `--fps` to `yacut export`) |
| `MISSING_FONT_ASSET` | error | `--strict-portable` requires explicit `kind: "font"` in `assets{}` | Declare a `.ttf/.otf/.ttc` font in `assets{}` (or omit `--strict-portable` to use built-in OFL `Inter` + `Noto Sans SC`) |
| `FONT_MISSING_GLYPHS` | error | No available font (draft + built-in OFL defaults + OS system fonts) covers character(s) | Bind a font covering those characters in `assets{}` (`kind: "font"`) |
| `INVALID_FONT_FILE` | error | Font file unreadable or corrupt under FreeType/HarfBuzz | Point `assets.<font_id>.path` to a valid `.ttf/.otf/.ttc/.woff` file |
| `UNSUPPORTED_FONT_FORMAT` | error | Unsupported font container/extension | Convert or replace with `.ttf`, `.otf`, `.ttc`, `.otc`, or `.woff` |
| `system_font_fallback_used` | warning | Characters resolved via local OS system font instead of draft/built-in OFL fonts | Bundle a SIL OFL-1.1 `kind: "font"` asset if cross-OS determinism or commercial certainty is needed |
| `font_not_bundled` / `font_license_warning` / `font_redistribution_restricted` | warning | Font portability or commercial license notice | Bundle an OFL font or set `license_ack: true` on `assets.<font_id>` when licensed |
