# YACut Lua 5.4 Vector DSL, Plaintext GLSL & `.yafx` Authoring Reference

YACut embeds **glslang + SPIRV-Cross + Lua 5.4 + Skia** directly inside the `yacut` binary. Author custom transitions, filters, and animated vector generators with **zero external compilers or Python scripts**.

> **Design Before Coding**: When authoring charts, KPI counters, callouts, or info-card motion graphics (`type: "graphic"`), load **[craft/motion-and-chart-design.md](craft/motion-and-chart-design.md)** first for frame grids, 1080p typography scales, 3-tier spring presets, hairline (`0.5 px`) chart growth, and jitter-free counter rules.

---

## 1. Zero-External-Tool Authoring Workflow

1. **Create a bare effect directory** inside `--resource-root` (e.g. `effects/callout/`) containing `package.json` (or `manifest.json`) plus `.frag` shader(s) and/or `.lua` script(s).
2. **Validate & inspect reflection**:
   ```bash
   yacut effect check effects/callout --json
   ```
   - Accepts a **bare directory**, a **`.yafx` archive**, or a **standalone `.frag` / `.glsl` / `.fs` file**.
   - Runs manifest validation, GLSL → SPIR-V 1.3 compilation, mobile-safe SPIR-V gate, MSL 2.3 translation, `std140` UBO reflection, and a Lua 5.4 `eval()` dry-run.
   - On failure (exit code `3`), `diagnostics[]` returns exact `{ shader, line, column, message }` entries mapped to your source lines.
3. **Live-test directly in `draft.json`**:
   - Reference the bare directory in L3 `assets{}` (e.g. `"gen_callout": "effects/callout"`).
   - Editing `.lua` / `.frag` / `package.json` on disk triggers automatic **`FsStamp -> reload_from_path() -> SHA-256`** hot-reload in Review Deck.
4. **Optional distribution pack**:
   ```bash
   yacut effect pack effects/callout -o packages/callout.yafx --mode precompiled --json
   ```
   - `--mode precompiled` (default): embeds compiled `.spv`, translated `.metal`, and reflected `uniform_buffer` for `0 ms` runtime load.
   - `--mode source`: packs plaintext `.frag`, `.lua`, assets, and compact `manifest.json` (smallest size; compiled on load).

---

## 2. Manifest (`package.json` / `manifest.json`)

Both `manifest.json` and `package.json` are accepted in bare directories (`manifest.json` takes precedence).

| Key | Required | Notes |
| :--- | :---: | :--- |
| `schema_version` | Yes | `1` |
| `id` | Yes | Reverse-DNS ID (e.g. `"com.custom.gen.callout"`) |
| `version` | Yes | Semver string (e.g. `"1.0.0"`) |
| `kind` | Yes | `"transition"` \| `"filter"` \| `"generator"` *(note: `.yafx` package manifests keep `"kind": "generator"`, while Draft v1 clips reference them with `"type": "graphic"`)* |
| `view_box` | No | `{ "width": W, "height": H }` or `[W, H]` — intrinsic sticker size (makes `sizing_mode` default to `"native_size"`) |
| `bounds_padding` | No | Canvas px expansion (`0..2048`) for glows/shadows: uniform number or `{"top","right","bottom","left"}` |
| `outputs` | No | Multi-outlet port names (`1..8` unique strings, default `["final"]`, e.g. `["final", "mask"]`; no `rt_`/`builtin:`/`input_a`/`input_b`) |
| `params` | No | Array of `{ "name", "type", "default", "min"?, "max"?, "animatable"? }`. `type`: `"f64"`, `"i64"`, `"bool"`, `"vec2"`, `"vec3"`, `"vec4"`, `"rgba"`, `"string"`, or `"json"` (non-animatable structured data) |
| `textures` | No | Array of `{ "binding": 1..8, "name", "source", "path"?, "color_mode"?, "filter"?, "address"? }`. `source`: `"input_a"`, `"input_b"` (`transition` only), `"package_asset"` (`color_mode`: `"data"` \| `"working_color"`), `"prev_pass"`, `"builtin"` (`"builtin:black"\|"white"\|"transparent"`). Auto-inferred for minimal shaders if omitted. |
| `entry_shader` / `shaders` | Unless `script` | Single shader (`"shaders/main.frag"` or `{ "glsl": "..." }`) or named multi-pass map `"shaders": { "blur_h": { "glsl": "...", "textures": [...] }, ... }`. **Omit both** for pure Lua `svg.*` / `canvas.*` packages. `uniform_buffer` is auto-reflected from plaintext GLSL. |
| `script` | No | `{ "engine": "lua54", "entry": "script.lua", "function": "eval" }` |

---

## 3. Plaintext GLSL Shaders (Two Modes)

Both modes compile to **Vulkan 1.1 / SPIR-V 1.3** and translate to **MSL 2.3** automatically, enforcing the mobile-safe gate (no `float64`/`int64`/extensions, UBO `<= 16 KB`, `<= 8` texture bindings). Working space is **linear-light premultiplied RGBA** (`RGBA16F` on GPU); UV `(0, 0)` is top-left, `(1, 1)` is bottom-right.

### Mode A — AI Body-Only Shorthand (Recommended for Fast Authoring)
Omit `#version` and write helper functions + `vec4 effect_main(vec2 uv)`. The engine auto-generates `#version 450`, `v_uv`, `out_color`, the `std140` `Params` UBO (system uniforms + `params[]`), `sampler2D` bindings, and `main()`, with error line numbers mapped back to your file:

```glsl
// shaders/glow_tint.frag (Body-Only)
vec4 effect_main(vec2 uv) {
  vec4 src = texture(u_tex_a, uv);
  float pulse = 0.5 + 0.5 * sin(u_progress * 6.2831853);
  return vec4(src.rgb + u_tint.rgb * (u_strength * pulse) * src.a, src.a);
}
```

### Mode B — Full GLSL 450
Start with `#version 450`, `layout(location = 0) in vec2 v_uv;`, `layout(location = 0) out vec4 out_color;`, UBO at `layout(set = 0, binding = 0, std140) uniform Params { ... };`, and `sampler2D` at `binding = 1..8`.
- **Exact 4 system uniform names**: `float u_progress;` (`[0, 1]`), `float u_duration_sec;`, `vec2 u_resolution;`, `float u_aspect;`.
- **Scriptless auto-mapping**: non-system UBO fields named `<param>` or `u_<param>` bind automatically to `manifest.params[]` (or use `"uniform_map": { "u_field": "param_name" }`).

---

## 4. Lua 5.4 Dual-Mode Vector & Shader DSL

### Sandbox & `eval(sys, p)` Contract
- **Pure deterministic function** (no frame-to-frame mutable globals; safe for scrub, reverse, and parallel export).
- **`sys` read-only table**: `progress` (`[0, 1]`), `duration_sec`, `time_sec` (`progress * duration_sec`), `width`, `height`, `aspect`.
- **`p` (`params`) read-only table**: evaluated L1 args; `"type": "json"` params arrive as **deep-frozen read-only Lua tables** with full `#t`, `ipairs(t)`, and `pairs(t)` support (plus standalone `json.decode(str)`).
- **Quotas**: `10,000` instructions / `2 MiB` RAM for standard shaders; auto-upgraded to **`100,000` instructions / `8 MiB` RAM** for `generator` / `CanvasPass` packages. Safe stdlib subset only (`math` without `random`, bounded `string`, `table` without `move`; no `io`/`os`/`require`).

### Module 1 — `svg.*` (Declarative SVG + Static Subtree Cache)
- `svg.render(xml_str)` → immutable `VectorScene` (auto-inlines `<style>` CSS rules).
- `svg.escape(str)` → XML-escapes `& < > " '`.
- `svg.cache(key, xml_str_or_fn)` → LRU-cached `VectorScene` keyed by `(pkg_sha256, key)`.
- `svg.asset(rel_path)` → loads & caches a bundled `.svg` inside the package.

### Module 2 — `canvas.*` (Imperative Skia 2D + Procedural Brushes)
- `canvas.render([width, height,] function(c) ... end)` → `VectorScene` (defaults to `view_box` or `(sys.width, sys.height)`).
- `canvas.cache(key, width, height, fn)` → cached sub-scene drawn via `c:draw_scene(scene [, x, y])`.
- `canvas.path(svg_d)` → `VectorPath` with `:length()`, `:pos_tan(progress) -> x, y, degrees`, `:bounds() -> {x, y, width, height}`.
- **First-class procedural brushes** (assign to `style.shader`, `style.fill_shader`, or `style.stroke_shader`; call `:with_transform({ x, y, scale, scale_x, scale_y, rotate })` for local matrix):
  - `canvas.shader(sksl_code, uniforms_tbl [, children_tbl])` — SkSL `SkRuntimeEffect` (SHA-256 cached; auto-reflects uniforms & nested child shaders).
  - `canvas.noise({ kind = "fractal"|"turbulence", freq = 0.03, freq_x?, freq_y?, octaves = 4, seed = 0, tile_w = 0, tile_h = 0 })` — Skia Perlin noise.
  - `canvas.linear_gradient(x0, y0, x1, y1, stops [, opts])`, `canvas.radial_gradient(cx, cy, r, stops [, opts])`, `canvas.sweep_gradient(cx, cy, stops [, opts])` — `stops` like `{{0.0, "#38BDF8"}, {1.0, {2.4, 1.2, 4.0, 1.0}}}` (**supports `> 1.0` linear HDR values**); `opts`: `{ tile = "clamp"|"repeat"|"mirror"|"decal", start_angle?, end_angle? }`.
- **Context `c` drawing methods**:
  - `c:clear(color)`, `c:draw_rect({x,y,w,h}, style)`, `c:draw_rrect({x,y,w,h}, r_or_rx_ry, style)`, `c:draw_circle(cx, cy, r, style)`, `c:draw_oval({x,y,w,h}, style)`, `c:draw_line(x0, y0, x1, y1, style)`, `c:draw_path(path_or_d, style)`, `c:draw_text(str, x, y, style)` (`y` = baseline by default, or `origin = "top_left"`), `c:draw_svg(scene_or_xml [, {x,y,w,h}])`, `c:draw_scene(scene [, x, y])`.
  - Scoped state: `c:with_transform({ x, y, scale, scale_x, scale_y, rotate, skew_x, skew_y, anchor = {ax, ay} }, fn)`, `c:with_clip(rect_or_path, fn)`, `c:with_layer({ opacity, blend, blur }, fn)`.
- **Style keys**: `fill`, `stroke`, `stroke_width` (`width`), `stroke_linecap` (`cap`), `stroke_linejoin` (`join`), `stroke_dasharray` (`dash`), `stroke_dashoffset` (`dash_offset`), `trim = {start, end [, offset]}`, `opacity`, `fill_opacity`, `stroke_opacity`, `shader` / `fill_shader` / `stroke_shader`, `shadow = {dx, dy, blur, color}`, `blur`, `blend`. Hex strings (`#RRGGBB[AA]`) auto-convert sRGB → linear; `{r, g, b [, a]}` float tables pass through linearly (preserving `> 1.0` HDR).

### Module 3 — `anim.*` (Deterministic Motion Math)
- `anim.timeline(t, { { at = {t0, t1}, from = v0, to = v1, easing = ... }, ... } [, default])`
- `anim.interpolate(t, in_range, out_range [, { easing, extrapolate = "clamp"|"extend"|"identity" }])`
- `anim.spring(t_sec, opts)` or `anim.spring({ mass = 1, stiffness = 180, damping = 20, velocity = 0, from = 0, to = 1, overshoot_clamping = false })` (1-arg form returns an easing closure for `timeline`/`interpolate`).
- `anim.stagger(index_1_based, total, global_progress [, overlap])`
- `anim.bezier(x1, y1, x2, y2 [, u])`
- Named easings: `linear`, `hold`, `ease_in`, `ease_out`, `ease_in_out`, plus `*_quad`, `*_cubic`, `*_quart`, `*_quint`, `*_expo`, `*_back`.
- Deterministic RNG/noise (replaces disabled `math.random`): `anim.hash(i [, seed]) -> [0, 1)`, `anim.noise2d(x, y [, seed]) -> [-1, 1]`.

### Module 4 — `text.*` (HarfBuzz + Bidi Layout Matching `c:draw_text`)
- `text.measure(str, style)` → `{ width, height, line_count, ascent, descent, baseline_y, baseline_centered }`
- `text.break_lines(str, max_width_px, style)` → `{ width, height, line_count, lines = { { text, x, y, baseline_y, width, height, ascent, descent }, ... } }`
- Style options: `{ font_family, font_asset, font_size, font_weight, italic, line_height, letter_spacing, align, max_lines, language }`.

---

## 5. `CanvasPass` + `CustomShaderPass` & Multi-Outlet `outputs[]` / `exports{}`

Return forms from `eval(sys, p)`:
1. **Single-pass shader**: `return { u_field = ... }`
2. **Single-pass vector generator**: `return svg.render(xml)` or `return canvas.render(w, h, fn)` (or raw `"<svg ...>"` string)
3. **Multi-pass & Multi-outlet pipeline (`<= 16` passes, shared `RGBA16F` `rt_*` pool)**:
   - A `CanvasPass` entry uses `{ canvas = scene, output = "rt_vec" }` (0 GPU texture inputs — do **not** pass `shader`/`inputs`/`uniforms`).
   - A `CustomShaderPass` entry uses `{ shader = "bloom", scale = 0.5, inputs = { u_vec = "rt_vec", u_blur = "rt_blur" }, uniforms = { u_gain = 1.4 }, output = "final" }` (`scale` in `[0.0625, 1.0]`).
   - **Multi-outlet `exports{}`** (when `manifest.outputs` has `> 1` port, e.g. `["final", "mask"]`):
     ```lua
     return {
       passes = { { canvas = mask_scene, output = "rt_mask" } },
       exports = { final = "input_a", mask = "rt_mask" }
     }
     ```
     Downstream tracks bind the secondary port directly via `tracks[].matte`:
     ```json
     "matte": { "from_effect": "fx_split_1", "port": "mask", "mode": "alpha" }
     ```
     `PlanCompiler` memoizes `EffectId -> NodeId` per frame, so the multi-outlet effect evaluates **strictly once per frame** with zero-copy fan-out to both the host track and the matted track.
