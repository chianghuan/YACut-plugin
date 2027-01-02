# YACut Draft v1 Cheat Sheet

Schema reference for authoring and repairing YACut Draft v1 JSON (`draft.v1.schema.json` / `yacut validate --json`).

---

## 1. L3 / L2 / L1 Hot-Reload Layers

- **L3** (`canvas`, `assets`, 10–100 ms): dimensions, asset paths (bare effect dirs auto hot-reload via `FsStamp -> SHA-256`), `idt`, `color_override`, fonts, external subtitles.
- **L2** (`tracks[]`, 0.1–1 ms): cuts, `speed`/`reversed`/`preserve_pitch`/`has_audio`, `graphic`/`adjustment` clips, `matte`/`guide`/`adjustment`, effects & transitions.
- **L1** (`params`, <0.05 ms): geometry, `opacity`/`crop_*`/`blend_mode`/`sizing_mode`, `vector_style`, `graphic` `args`, `volume`/`mute`/`fade_in`/`fade_out`, `text_style`, `bypass`, effect `args`, keyframes. *(Patch only L1 when iterating; set a field to `null` to reset.)*

---

## 2. Top-Level Structure & Canvas

```json
{ "version": 1, "canvas": { "width": 1920, "height": 1080 }, "assets": {}, "tracks": [], "params": {} }
```
- **`canvas`** (required, L3; no `canvas.fps`—use `--workflow` / `export --fps`): `{ "width", "height" }` (positive even integers; takes precedence) or `{ "preset": "480p"|"720p"|"1080p"|"1440p"|"2k"|"2160p"|"4k", "aspect"?: "W:H" }` (default `"16:9"`, e.g. `"9:16"`, `"1:1"`, `"4:3"`, `"2.39:1"`).

---

## 3. Assets (`assets.<asset_id>`)

Pure path-based (no inline GLSL/Lua/SVG in `draft.json`). Value is a relative POSIX string (`"a1": "media/clip.mp4"`, `"g1": "effects/callout"`) or object:

| Field | Type / Default | Notes |
| :--- | :--- | :--- |
| `path` | `string` (req) | Relative POSIX from `--resource-root` (no `/`, `\`, `C:`). `kind: "media"` accepts media (`../` ok), `.svg`/`.lot`, `.yafx`, and bare effect dirs (inside `--resource-root`, no `..`/symlink escape, containing `package.json` or `manifest.json`). `font`/`subtitle` must be regular files. |
| `kind` | `"media"` | `"media"` \| `"font"` \| `"subtitle"` |
| `font_family` / `face_index` / `license_ack` | `null` / `0` / `false` | `kind: "font"` (`face_index` for `.ttc`/`.otc`; `license_ack: true` suppresses `font_license_warning`) |
| `language` | `null` | BCP-47 tag (e.g. `"en"`, `"zh-Hans"`, `"ja"`) for `kind: "subtitle"` |
| `idt` | `null` | `{ "lut": "luts/x.cube", "output_transfer", "output_primaries" }` |
| `color_override` | `null` | `{ "primaries", "transfer", "matrix", "range" }` |

Color enums: `primaries`/`output_primaries`: `"bt709"`, `"rec709"`, `"bt601"`, `"display_p3"`, `"p3"`, `"bt2020"`, `"rec2020"`, `"aces_ap0"`, `"aces_ap1"`, `"acescg"` · `transfer`/`output_transfer`: `"linear"`, `"bt709"`, `"rec709"`, `"bt1886"`, `"sdr"`, `"srgb"`, `"pq"`, `"hlg"` · `matrix`: `"bt709"`, `"rec709"`, `"bt601"`, `"bt2020"`, `"bt2020_ncl"`, `"identity"`, `"rgb"` · `range`: `"limited"` (`"tv"`, `"video"`), `"full"` (`"pc"`).

---

## 4. Tracks, Clips & Transitions (`tracks[]`)

Composited bottom-to-top in array order (or by `clip.layer`).

### Track Fields
- `id` (req, unique), `name` (opt string — human-readable display label shown in Review Deck timeline, e.g. `"Main Video"`, `"BGM"`, `"中文双语字幕"`; does not replace `id` for `params.tracks` / `matte` references), `kind` (req): `"video"` \| `"audio"` \| `"subtitle"`, `clips` (default `[]`), `transitions` (`video` only).
- `matte` (`video` only, acyclic — else `MATTE_DEPENDENCY_CYCLE`): `{ "track": "<id>", "mode"?: "alpha"|"inv_alpha"|"luma"|"inv_luma", "port"?: int|string }` OR `{ "from_effect": "<effect_id>", "port"?: int|string, "mode"?: ... }` (`track` & `from_effect` mutually exclusive; `mode` default `"alpha"`, `port` default `0` or port name e.g. `"mask"`). **Cannot** attach to or reference an `adjustment: true` track/effect, and cannot self-reference.
- `guide` (`video` only, `bool`, default `false`): hidden matte source (not composited). Mutually exclusive with `adjustment`.
- `adjustment` (`video` only, `bool`, default `false`): grades all layers below via `effects[]`. Omit `clips[]` for full-timeline `__track_adjustment__`, or add `"type": "adjustment"` clips for `[start, end)` intervals. Mutually exclusive with `guide`.
- `effects`: `[{ "id", "asset", "kind"?: "filter" }]`, `{ "id", "builtin": "clahe" }`, or `{ "id", "builtin": "color_grade", "lut"?: "<asset_id>" }` (clips, tracks, and `adjustment: true` tracks; `"builtin"` and `"asset"` mutually exclusive; `"clahe"` takes no `"lut"`).
- Subtitle track optional: `asset` (`kind: "subtitle"`), `language`, `default` (≤1 track, else `MULTIPLE_DEFAULT_SUBTITLE_TRACKS`), `forced`, `sdh`, `offset_ms` (signed ms shift), `source_in_ms` (non-negative ms lead trim). *(Tip: `yacut extract-audio draft.json --resource-root . -o out.wav` also accepts a multi-track draft.)*

### Clip Fields
| Field | Applies / Default | Notes |
| :--- | :--- | :--- |
| `id`, `type` | All (req) | `video`: `"video"\|"image"\|"text"\|"graphic"\|"adjustment"` · `audio`: `"audio"` · `subtitle`: `"text"` |
| `asset` | `video`/`audio`/`image`/`graphic` | Key in `assets{}` (`graphic`: `.svg`, `.lot`/`.json`, bare effect dir / `.yafx` with `"kind": "generator"`, or `package_id`; omit on `text`/`adjustment`) |
| `layer` | track index (`0` audio) | Compositing z-order (`uint32`) |
| `timeline` | All (req) | `{ "start": int >= 0, "end": int > start \| "auto" }` — half-open `[start, end)` **timeline ms**. `"end": "auto"` is supported on `graphic`/`image`/`adjustment`/`text` clips (auto-fits the max `end` of fixed-duration content tracks, defaulting to `10000` ms when empty, and recalculates on every draft update; rejected on `video`/`audio` clips). |
| `source` | `video`/`audio` (opt `graphic`) | `{ "in": int >= 0 }` — **omit `source.out`** (auto-derived `in + (end - start) * speed`; omit on `image`/`text`/`adjustment`) |
| `speed` / `reversed` / `preserve_pitch` | `1.0` / `false` / `true` | `speed > 0` (recommended `[0.25, 4.0]`); WSOLA pitch preservation |
| `has_audio` | `true` (`video` only) | Set `false` to mute embedded audio (`graphic` is always mute) |
| `text`, `font_asset`, `font_family`, `words[]` | `text` clips | Inline `clip.words[]` strictly requires `"text"` (not `"word"`) + `start_ms`/`end_ms` |
| `effects[]` | `[]` (`video` track) | `{ "id", "asset", "start"?: uint32, "end"?: uint32, "kind"?: "filter" }`, `{ "id", "builtin": "clahe" }`, or `{ "id", "builtin": "color_grade", "lut"?: "<lut_asset>" }` on `video`/`image`/`text`/`graphic`. Array order sets execution order (`chroma_key.yafx` → `clahe` → `color_grade`); `start`/`end` are 0-based **UTF-32** `[start, end)` valid **only on `text` clips**. |

> **Built-in `clahe` (opt-in dehaze / local contrast)**: `{ "id": "fx_clahe", "builtin": "clahe" }` (no `"asset"`, no `"lut"`). Place after `builtin/chroma_key.yafx` and before `builtin: "color_grade"` solely on foggy/hazy/underwater/backlit clips with weak local contrast (omit on well-lit high-contrast shots). Optional keyframeable L1 `args` (clip-local ms): `clip_limit` (`f64`, `2.0`, `[1.0, 10.0]`), `tiles_x`/`tiles_y` (`i64`, `8`/`8`, `[2, 16]`), `strength` (`f64`, `0.5`, `[0.0, 1.0]`, `<= 0` skips pass), `global_blend` (`f64`, `0.25`, `[0.0, 1.0]`, keep `>= 0.20` on video to prevent pumping with deterministic seek; see [color-grading.md](color-grading.md)).
>
> **Built-in single-pass `color_grade`**: `{ "id": "fx_grade", "builtin": "color_grade", "lut"?: "<cube_asset>" }` runs optional WB (`wb_gain`), Log Levels (`in_black`/`in_white`/`gamma`/`out_black`/`out_white`), and `.cube` Look LUT (`lut_space`, `lut_intensity`, `intensity`) in 1 pass via L1 `params.effects.<id>.args` (skipping unset/identity steps; see [color-grading.md](color-grading.md)).

### Transition Fields (`video` tracks only)
> No hardcoded built-in transitions exist—omitted or unavailable `asset` falls back cleanly to a hard cut. Inspect existing project `.yafx` or bare effect directories via `yacut effect check <path> --json`.

| Field | Req / Default | Notes |
| :--- | :--- | :--- |
| `id`, `from_clip`, `to_clip`, `duration` | Yes | Same-track adjacent clips (`from.end == to.start`, `from != to`), `duration >= 1` ms; bind args in `params.effects[id]` |
| `asset` | `null` | Key in `assets{}` (bare effect dir, `.yafx`, or `package_id`); omitted/missing → hard cut |
| `layout` / `alignment` / `overflow` | `"handle"` / `0.5` / `"freeze_edge"` | `layout`: `"handle"\|"ripple"` · `alignment`: `[0, 1]` · `overflow`: `"freeze_edge"\|"transparent"\|"loop"` |

---

## 5. Hot-Reload Parameters (`params`)

- **`params.tracks.<track_id>`**: `volume` (`AnimDouble >= 0`, default `1.0`), `mute` (`bool`); subtitle tracks: `text_style`, `subtitle_position` (`anchor_preset`, `margin_x`/`margin_y` in **`[0.0, 0.49]`** hard range, `offset_x`, `offset_y`).
- **`params.clips.<track_id/clip_id | clip_id>`** (scoped key wins; applies to `video`, `image`, `graphic`, `audio`, and `video`-track `text`):
  - **Geometry**: `x`, `y` (center-origin normalized), `scale` / `scale_x` / `scale_y`, `rotation` (cw deg), `anchor_x`/`anchor_y` (default `0.5`), `flip_x`/`flip_y`. Center-anchor scaling keeps `(0, 0)` centered; for corner PiP (`scale = s < 1`), set `x = ±(0.5 - s*0.5 - margin)` or `anchor = (0, 0)`.
  - **Appearance**: `opacity` (`[0, 1]`), `crop_left`/`right`/`top`/`bottom` (`[0, 1)`, opposite sums `< 1.0`), `blend_mode` (`"normal"|"source_over"|"add"|"multiply"|"screen"|"overlay"|"soft_light"`), `sizing_mode` (`"native_size"|"fit_canvas"|null`; defaults `"native_size"` for `.svg`/`.lot`/generators with `view_box`, else `"fit_canvas"`).
  - **Vector Style (`graphic`/vector, L1)**: `vector_style` — `trim_start`/`trim_end`/`trim_offset` (`AnimDouble`), `global`, and `overrides["#id"]` (or direct `"#id"`): `fill`, `stroke` (`#RRGGBB[AA]`/`[r,g,b,a]`/`rgba` keyframes), `stroke_width`, `opacity`, `visible`.
  - **Graphic Args (`graphic`, L1)**: `args` — 9 `AnimValue` types (clip-local ms keyframes) + non-animatable `{"type": "json", "value": <json>}` (or raw JSON object/array; keyframes forbidden).
  - **Audio (`video`/`audio`)**: `volume` (`>= 0`, linear: `1.0=0dB`, `0.5≈-6dB`, `0.25≈-12dB`, `0.125≈-18dB`, `0.05≈-26dB`), `mute`, `fade_in`/`fade_out` (int ms `>= 0`).
  - **Text (`text` clips & subtitle tracks, `#RRGGBBAA` hex)**: `text_style`:
    - *Typography & Layout*: `text` (L1 hot-override copy), `font_asset`, `font_family`, `font_size`, `font_weight` (`100–900`), `italic`, `underline`, `strikethrough`, `color`, `stroke_color`, `stroke_width`, `shadow_*`, `background_color`, `background_mode`, `background_radius`, `background_padding` (or `_x`/`_y`), `align`, `line_height`, `letter_spacing`, `direction`, `writing_mode`, `box_width`/`box_height` (`[0, 1]` auto-wrap box), `wrap_mode` (`"auto_wrap"|"no_wrap"`), `max_lines`, `overflow` (`"visible"|"clip"|"shrink_to_fit"`), `min_font_size`, `reference_white_nits` (HDR).
    - *Rich `spans[]`* (UTF-32 `[start, end)`): `color`, `font_size`, `font_size_scale`, `font_weight`, `italic`, `underline`, `strikethrough`, `font_asset`, `font_family`, `stroke_color`, `stroke_width`, `background_color`, `baseline_offset`.
    - *Declarative `animators[]`*: `preset`, `unit` (`"grapheme"|"word"|"line"`), `order_space` (`"logical"|"visual"`), `scope` (`"text"|"line"`), `phase` (`"in"|"out"|"range"|"loop"`), `order` (`"forward"|"reverse"|"center_out"|"random"`), `easing` (**6 easings only—forbids `"handles"`**), `duration_ms`, `delay_ms`, `start_ms`, `end_ms`, `period_ms`, `overlap`, `offset_x`/`y`, `scale_x`/`y`, `rotation_deg`, `opacity`, `tracking_offset`, `color`.
- **`params.effects.<effect_id | transition_id>`**: `bypass` (`bool`, default `false`), `args` (`name -> AnimValue`; `null` removes).

---

## 6. Time Coordinates & Keyframe Syntax

- **Units** (monotonic non-decreasing `t`): `clips[].timeline` = **timeline ms** · `params.clips.*` / `params.tracks.*` / clip `params.effects.*` = **clip-local ms** (`0` = clip start) · transition `params.effects.<tr_id>.args.*` = **normalized `[0.0, 1.0]`**.
- **`AnimDouble`**: number (`0.85`) or `{ "keyframes": [{ "t": 0, "v": 0.0, "easing": "ease_out" }, { "t": 500, "v": 1.0 }] }`.
- **`AnimValue`**: literal or `{ "type": "f64"|"i64"|"bignumber"|"bool"|"vec2"|"vec3"|"vec4"|"rgba"|"string", "value"|"keyframes": ... }`.
- **Easing (`easing`/`interp`, default `"linear"`)**: `"linear"`, `"hold"`, `"ease_in"`, `"ease_out"`, `"ease_in_out"`, `"bezier"` (`"ease": [x1,y1,x2,y2]`), `"handles"` (`"in_handle"`/`"out_handle": [dt,dv]`; **forbidden in `text_style.animators[].easing`**).

---

## 7. Non-Obvious Validation Codes

`yacut validate --json` returns self-explanatory `message`, `hint`, and JSON Pointer `path` for standard range/syntax errors. Watch for these structural gotchas:

| Code | Sev | Fix |
| :--- | :---: | :--- |
| `UNKNOWN_FIELD` | err | Misplaced field (e.g. `canvas.fps`, L2 `clip.volume`/`scale`, or `"word"` in `clip.words[]`); move L1 params to `/params/clips/<id>/...` or use `"text"` |
| `SPAN_EFFECTS_NOT_ALLOWED_IN_L1` | err | Move `.yafx` / bare-dir filter from L1 `spans[]` to L2 `clip.effects[]` with `[start, end)` UTF-32 indices |
| `INVALID_EFFECT_DIRECTORY` | err | Effect directory must stay inside `--resource-root` and contain `package.json` (recommended) or `manifest.json` |
| `MATTE_DEPENDENCY_CYCLE` | err | Break self-loop or directed cycle across `tracks[].matte` (`track` / `from_effect`) |
| `NON_ANIMATABLE_JSON_PARAM` | err | Replace `keyframes` on `"type": "json"` args with static `"value"` (or raw JSON object/array) |
| `MISSING_FONT_ASSET` / `FONT_MISSING_GLYPHS` / `UNSUPPORTED_FONT_FORMAT` | err | Declare a valid `.ttf`/`.otf`/`.ttc`/`.otc`/`.woff` `kind: "font"` asset covering the glyphs (or omit `--strict-portable` to use built-in OFL `Inter` + `Noto Sans SC`) |
| `system_font_fallback_used` / `font_not_bundled` / `font_license_warning` / `font_redistribution_restricted` | warn | Bundle a SIL OFL-1.1 font for cross-OS determinism, or set `license_ack: true` when commercially licensed |
