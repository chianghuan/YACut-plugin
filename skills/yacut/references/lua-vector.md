# YACut Lua 5.4 Vector Graphics & Generator Reference

YACut embeds **Lua 5.4 + Skia** directly inside `yacut`. Author animated data charts, KPI counters, HUD callouts, lower-thirds, and procedural vector generators as **plaintext bare directories (`package.json`)** with zero external compilers.

> **Design Before Coding**: When authoring charts, KPI counters, callouts, or info-card motion graphics (`type: "graphic"`), load **[craft/motion-and-chart-design.md](craft/motion-and-chart-design.md)** first for frame grids, 1080p typography scales, 3-tier spring presets, hairline (`0.5 px`) chart growth, and jitter-free counter rules.
>
> **Chaining GPU Post-FX**: Lua vector charts and graphics can chain multi-pass GLSL shaders (e.g. HDR bloom, glow, chromatic aberration, or multi-outlet mattes) inside the **same** package—see **[glsl-shaders.md](glsl-shaders.md)** for `CustomShaderPass` and `exports{}`.

---

## 1. Plaintext Lua Generator Workflow

Author bare directories (`package.json` + `scripts/` + optional `assets/`) and validate with `yacut effect check` (never pack `.yafx` archives):

1. **Create a bare directory** inside `--resource-root` (e.g. `effects/badge/`) with **`package.json`** (always use `package.json` so shorthands work cleanly; omit `entry_shader`/`shaders` for pure Lua packages).
2. **Validate & dry-run `eval()`**:
   ```bash
   yacut effect check effects/badge --json
   ```
3. **Reference in `draft.json`**: declare `"gen_badge": "effects/badge"` in L3 `assets{}` and place a `"type": "graphic"` clip on a `video` track (auto hot-reloads on edit via `FsStamp -> SHA-256`).

### Minimal Copy-Paste Template (`package.json` + `scripts/main.lua` + `assets/*.svg`)

```json
{
  "schema_version": 1,
  "id": "com.custom.gen.badge",
  "version": "1.0.0",
  "kind": "generator",
  "view_box": [480, 120],
  "params": [
    { "name": "title", "type": "string", "default": "LIVE" },
    { "name": "items", "type": "json", "default": [{ "label": "Q1", "val": 45 }] }
  ],
  "script": { "engine": "lua54", "entry": "scripts/main.lua", "function": "eval" }
}
```
- **SVG/Asset Auto-Discovery**: Files placed under `assets/`, `svgs/`, or `.svg` files at the package root are automatically discovered and readable via `svg.asset("assets/icon.svg")` or `c:draw_svg_asset("assets/icon.svg", { x = 16, y = 16, w = 48, h = 48 })`.
- **`"type": "json"` params**: Forbid `min`, `max`, and `animatable: true`; accept native JSON objects/arrays directly in `default` (no manual string escaping), and arrive in Lua `p` as deep-frozen read-only tables supporting `#t`, `ipairs(t)`, and `pairs(t)`.
- **Canvas Aspect-Ratio Switching (`sizing`)**: For full-bleed backgrounds, omit `view_box` and draw against `(sys.width, sys.height)` so any ratio (`16:9` / `9:16` / `1:1`) fills cleanly. For fixed-design scenes or HUDs with `view_box` (e.g. `[1920, 1080]`), add `"sizing": "fit_canvas"` in `package.json` so aspect changes rasterize and composite with distortion-free `aspect_fit` (leave `"sizing"` omitted for pixel-sized stickers/lower-thirds that should stay `native_size`).

---

## 2. Sandbox & `eval(sys, p)` Contract

- **Pure deterministic function** (no frame-to-frame mutable globals; safe for scrub, reverse, and parallel export).
- **`sys` read-only table**: `progress` (`[0, 1]`), `duration_sec`, `time_sec` (`progress * duration_sec`), `width`, `height`, `aspect`.
- **`p` (`params`) read-only table**: evaluated L1 `params.clips.<id>.args` (plus standalone `json.decode(str)` / `anim.parse_json(str)`).
- **Quotas**: `10,000` instructions / `2 MiB` RAM for standard shaders; auto-upgraded to **`100,000` instructions / `8 MiB` RAM** for `generator` / `CanvasPass` packages. Safe stdlib subset only (`math` without `random`, bounded `string`, `table` without `move`; no `io`/`os`/`require`).

---

## 3. Four-Module Lua 5.4 Vector DSL

### Module 1 — `svg.*` (Declarative SVG + Static Subtree Cache)
- `svg.render(xml_str)` → immutable `VectorScene` (auto-inlines `<style>` CSS rules).
- `svg.escape(str)` → XML-escapes `& < > " '`.
- `svg.cache(key, xml_str_or_fn)` → LRU-cached `VectorScene` keyed by `(pkg_sha256, key)`.
- `svg.asset(rel_path)` → loads & caches a bundled `.svg` inside the package.

### Module 2 — `canvas.*` (Imperative Skia 2D + Procedural Brushes)
- `canvas.render([width, height,] function(c) ... end)` → `VectorScene` (defaults to `view_box` or `(sys.width, sys.height)`; `VectorScene` exposes `:width()` and `:height()`).
- `canvas.cache(key, width, height, fn)` → cached sub-scene drawn via `c:draw_scene(scene [, x, y])`.
- `canvas.path(svg_d)` → `VectorPath` with `:length()`, `:pos_tan(progress) -> x, y, degrees`, `:bounds() -> {x, y, width, height}`.
- **First-class `VectorShader` brushes** (assign directly to `style.fill`, `style.stroke`, `style.shader`, `style.fill_shader`, or `style.stroke_shader`; call `:with_transform({ x, y, scale, scale_x, scale_y, rotate })` for local matrix):
  - `canvas.shader(sksl_code, uniforms_tbl [, children_tbl])` — SkSL `SkRuntimeEffect` (SHA-256 cached; auto-reflects uniforms & nested child shaders).
  - `canvas.noise({ kind = "fractal"|"turbulence", freq = 0.03, freq_x?, freq_y?, octaves = 4, seed = 0, tile_w = 0, tile_h = 0 })` — Skia Perlin noise.
  - `canvas.linear_gradient(x0, y0, x1, y1, stops [, opts])`, `canvas.radial_gradient(cx, cy, r, stops [, opts])`, `canvas.sweep_gradient(cx, cy, stops [, opts])` — `stops` like `{{0.0, "#38BDF8"}, {1.0, {2.4, 1.2, 4.0, 1.0}}}` (**supports `> 1.0` linear HDR values**); `opts`: `{ tile = "clamp"|"repeat"|"mirror"|"decal", start_angle?, end_angle? }`.
- **Context `c` drawing methods**:
  - `c:clear(color)`, `c:draw_rect({x,y,w,h}, style)`, `c:draw_rrect({x,y,w,h}, r_or_rx_ry, style)`, `c:draw_circle(cx, cy, r, style)`, `c:draw_oval({x,y,w,h}, style)`, `c:draw_line(x0, y0, x1, y1, style)`, `c:draw_path(path_or_d, style)`, `c:draw_text(str, x, y, style)` (`y` = baseline by default, or `origin = "top_left"`), `c:draw_svg(scene_or_xml [, {x,y,w,h}])`, `c:draw_svg_asset(rel_path [, {x,y,w,h}])`, `c:draw_scene(scene [, x, y])`.
  - Scoped state: `c:with_transform({ x, y, scale, scale_x, scale_y, rotate, skew_x, skew_y, anchor = {ax, ay} }, fn)`, `c:with_clip(rect_or_path, fn)`, `c:with_layer({ opacity, blend, blur }, fn)`.
- **Style keys**: `fill` (alias `color`, accepts color or `VectorShader`), `stroke` (accepts color or `VectorShader`), `stroke_width` (`width`), `stroke_linecap` (`cap`), `stroke_linejoin` (`join`), `stroke_dasharray` (`dash`), `stroke_dashoffset` (`dash_offset`), `trim = {start, end [, offset]}`, `opacity`, `fill_opacity`, `stroke_opacity`, `shader` / `fill_shader` / `stroke_shader`, `shadow = {dx, dy, blur, color}`, `blur`, `blend`. Hex strings (`#RRGGBB[AA]`) auto-convert sRGB → linear; `{r, g, b [, a]}` float tables pass through linearly (preserving `> 1.0` HDR).

### Module 3 — `anim.*` (Deterministic Motion Math)
- `anim.timeline(t, { { at = {t0, t1}, from = v0, to = v1, easing = ... }, ... } [, default])`
- `anim.interpolate(t, in_range, out_range [, { easing, extrapolate = "clamp"|"extend"|"identity" }])`
- `anim.spring(t_sec, opts)` or `anim.spring({ mass = 1, stiffness = 180, damping = 20, velocity = 0, from = 0, to = 1, overshoot_clamping = false })` (1-arg form returns an easing closure for `timeline`/`interpolate`).
- `anim.stagger(index_1_based, total, global_progress [, overlap])`
- `anim.bezier(x1, y1, x2, y2 [, u])`
- Named easings (also callable directly as standalone functions `anim.<easing>(u)`): `linear`, `hold`, `ease_in`, `ease_out`, `ease_in_out`, plus `*_quad`, `*_cubic`, `*_quart`, `*_quint`, `*_expo`, `*_back`.
- Deterministic RNG/noise & JSON: `anim.hash(i [, seed]) -> [0, 1)`, `anim.noise2d(x, y [, seed]) -> [-1, 1]`, `anim.parse_json(str)`.

### Module 4 — `text.*` (HarfBuzz + Bidi Layout Matching `c:draw_text`)
- `text.measure(str, style)` → `{ width, height, line_count, ascent, descent, baseline_y, baseline_centered }` (pass `max_width` in `style` for single-call wrapped measurement).
- `text.break_lines(str, max_width_px, style)` → `{ width, height, line_count, lines = { { text, x, y, baseline_y, width, height, ascent, descent }, ... } }`.
- Style options: `{ font_family, font_asset, font_size, font_weight (number or "light"|"normal"|"regular"|"medium"|"semibold"|"bold"), italic, line_height, letter_spacing, align, max_width, max_lines, direction ("ltr"|"rtl"|"auto"), language }`.

---

## 4. `CanvasPass` + Chaining GLSL Shaders & Multi-Outlet Mattes

Return forms from `eval(sys, p)`:
1. **Single-pass vector generator**: `return svg.render(xml)` or `return canvas.render(w, h, fn)` (or raw `"<svg ...>"` string).
2. **Multi-pass `CanvasPass` + GLSL post-FX (`<= 16` passes)**:
   - A `CanvasPass` entry uses `{ canvas = scene, output = "rt_vec" }` (0 GPU texture inputs—do **not** pass `shader`/`inputs`/`uniforms`).
   - Chain downstream GLSL passes (`CustomShaderPass`, e.g. HDR bloom, glow, distortion) and/or multi-outlet `exports{}` (`{ final = "rt_out", mask = "rt_mask" }`)—see **[glsl-shaders.md](glsl-shaders.md)** §4 for full shader pass and `tracks[].matte` binding syntax.
