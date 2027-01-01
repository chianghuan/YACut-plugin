# YACut Plaintext GLSL Shaders & Multi-Pass Effect Reference

YACut embeds **glslang + SPIRV-Cross** directly inside `yacut`. Author custom GPU transitions, clip filters, multi-pass HDR bloom/glow chains, and multi-outlet mattes as **plaintext bare directories (`package.json`)** with zero external compilers.

> **Need Lua 5.4 Vector Graphics / Charts?** Load **[lua-vector.md](lua-vector.md)** for Skia `canvas.*` / `svg.*` / `text.*` / `anim.*` generators (which can also chain multi-pass GLSL shaders in the same package).

---

## 1. Plaintext Shader Workflow

Agents **only** author **plaintext bare directories** (`package.json` + optional `shaders/`) and validate them with `yacut effect check`—never pack `.yafx` archives:

1. **Create a bare effect directory** inside `--resource-root` (e.g. `effects/warm_pulse/`) containing **`package.json`** (always use `package.json`, never `manifest.json`—shorthands like numeric `bounds_padding` or path-string `entry_shader` only work in `package.json` and fail with `invalid_argument` in `manifest.json`).
2. **Validate & inspect reflection**:
   ```bash
   yacut effect check effects/warm_pulse --json
   ```
   - Accepts a **bare directory** or a **standalone `.frag` / `.glsl` / `.fs` file**.
   - Runs manifest validation, GLSL → SPIR-V 1.3 compilation, mobile-safe SPIR-V gate, and `std140` UBO reflection (on macOS/Apple builds, also validates MSL 2.3 translation).
   - On failure (exit code `3`), `diagnostics[]` returns exact `{ shader, line, column, message }` entries mapped to your source lines.
3. **Reference directly in `draft.json`**:
   - Declare the bare directory in L3 `assets{}` (e.g. `"fx_pulse": "effects/warm_pulse"`).
   - Editing `package.json` or `.frag` on disk triggers automatic **`FsStamp -> reload_from_path() -> SHA-256`** hot-reload in Review Deck.

### Minimal Copy-Paste Templates

**(a) Single-file `package.json` with inline Body-Only GLSL (`glsl_source`)**:
```json
{
  "schema_version": 1,
  "id": "com.custom.filter.warm_pulse",
  "version": "1.0.0",
  "kind": "filter",
  "params": [
    { "name": "strength", "type": "f64", "default": 0.35, "min": 0.0, "max": 1.0 },
    { "name": "tint", "type": "rgba", "default": [1.0, 0.72, 0.4, 1.0] }
  ],
  "entry_shader": {
    "glsl_source": "vec4 effect_main(vec2 uv) {\n  vec4 s = texture(u_input, uv);\n  float p = 0.5 + 0.5 * sin(u_progress * 6.2831853);\n  return vec4(s.rgb + u_tint.rgb * (u_strength * p) * s.a, s.a);\n}"
  }
}
```

**(b) `package.json` + `shaders/main.frag`**:
```json
{
  "schema_version": 1,
  "id": "com.custom.filter.glow_tint",
  "version": "1.0.0",
  "kind": "filter",
  "bounds_padding": 24,
  "params": [{ "name": "strength", "type": "f64", "default": 0.6, "min": 0.0, "max": 2.0 }],
  "entry_shader": "shaders/main.frag"
}
```

---

## 2. `package.json` Manifest Contract

| Key | Required | Notes |
| :--- | :---: | :--- |
| `schema_version` | Yes | `1` |
| `id` | Yes | Reverse-DNS ID (e.g. `"com.custom.filter.glow_tint"`) |
| `version` | Yes | Semver string (e.g. `"1.0.0"`) |
| `kind` | Yes | `"transition"` \| `"filter"` \| `"generator"` *(generators are referenced in Draft v1 clips as `"type": "graphic"`)* |
| `view_box` | No | `{ "width": W, "height": H }` or `[W, H]` — intrinsic size for generators (defaults `sizing_mode` to `"native_size"` unless `sizing` is set) |
| `sizing` | No | `"fit_canvas"` \| `"native_size"` — explicit default sizing for generators (use `"fit_canvas"` on full-frame scene/HUD packages with `view_box` for aspect-fit across canvas ratio switches) |
| `bounds_padding` | No | Canvas px expansion (`0..2048`) for glows/shadows: uniform number (`package.json` only) or `{"top","right","bottom","left"}` |
| `outputs` | No | Multi-outlet port names (`1..8` unique strings, default `["final"]`, e.g. `["final", "mask"]`; no `rt_`/`builtin:`/`input_a`/`input_b`) |
| `params` | No | Array of `{ "name", "type", "default", "min"?, "max"?, "animatable"? }`. `type`: `"f64"`, `"i64"`, `"bignumber"`, `"bool"`, `"vec2"`, `"vec3"`, `"vec4"`, `"rgba"`, `"string"`, or `"json"`. **`"json"` forbids `min`, `max`, and `animatable: true`** (`invalid_argument`), and accepts native JSON objects/arrays directly in `default`. |
| `textures` | No | Array of `{ "binding": 1..8, "name", "source", "path"?, "color_mode"?, "filter"?, "address"? }`. `source`: `"input_a"`, `"input_b"` (`transition` only), `"package_asset"` (`color_mode`: `"data"` \| `"working_color"`), `"prev_pass"`, `"builtin"` (`"builtin:black"\|"white"\|"transparent"`). Auto-inferred if omitted. |
| `entry_shader` / `shaders` | Yes (shader pkg) | Single shader (`"shaders/main.frag"`, `{ "glsl": "shaders/main.frag" }`, or inline `{ "glsl_source": "..." }`) or named multi-pass map `"shaders": { "blur_h": { "glsl" \| "glsl_source": "...", "textures": [...] }, ... }`. `uniform_buffer` is auto-reflected from plaintext GLSL; explicit `uniform_buffer.fields[]` also supports `"color_space": "linear" \| "srgb"` to control sRGB→Linear conversion in linear working space. |
| `script` | No | `{ "engine": "lua54", "entry": "scripts/main.lua", "function": "eval" }` for dynamic uniform math, multi-pass scheduling, or `CanvasPass` + shader chains. |

---

## 3. Plaintext GLSL Modes & Auto-Reflection

Both modes compile to **Vulkan 1.1 / SPIR-V 1.3** (and translate to **MSL 2.3** on macOS/Apple builds), enforcing the mobile-safe gate (no `float64`/`int64`/extensions, UBO `<= 16 KB`, `<= 8` texture bindings). Working space is **linear-light premultiplied RGBA** (`RGBA16F` on GPU); UV `(0, 0)` is top-left, `(1, 1)` is bottom-right.

### Mode A — AI Body-Only Shorthand (Recommended)
Omit `#version` and write helper functions + `vec4 effect_main(vec2 uv)`. The engine auto-generates `#version 450`, `v_uv`, `out_color`, the `std140` `Params` UBO (system uniforms + `params[]`), `sampler2D` bindings, and `main()`, mapping diagnostics back to your source lines.
- **Default auto-injected `sampler2D` names when `textures[]` is omitted**:
  - `filter`: injects **`u_input`** (falls back to `u_tex_a` only if `u_input` does not appear and `u_tex_a` appears).
  - `transition`: injects **`u_tex_a`** (or `u_input`) + **`u_tex_b`**.
  - `generator`: injects **no textures**.
  - Standalone `yacut effect check foo.frag` infers `transition` if `u_tex_b` is present, else `filter`.

```glsl
// shaders/glow_tint.frag (Body-Only filter)
vec4 effect_main(vec2 uv) {
  vec4 src = texture(u_input, uv);
  float pulse = 0.5 + 0.5 * sin(u_progress * 6.2831853);
  return vec4(src.rgb + u_tint.rgb * (u_strength * pulse) * src.a, src.a);
}
```

### Mode B — Full GLSL 450
Start with `#version 450`, `layout(location = 0) in vec2 v_uv;`, `layout(location = 0) out vec4 out_color;`, UBO at `layout(set = 0, binding = 0, std140) uniform Params { ... };`, and `sampler2D` at `binding = 1..8`.
- **Exact 4 system uniform names**: `float u_progress;` (`[0, 1]`), `float u_duration_sec;`, `vec2 u_resolution;`, `float u_aspect;`.
- **Scriptless auto-mapping**: non-system UBO fields named `<param>` or `u_<param>` bind automatically to `params[]` (or use `"uniform_map": { "u_field": "param_name" }`).

---

## 4. Multi-Pass & Multi-Outlet `outputs[]` / `exports{}`

With a companion Lua `eval(sys, p)` script (`script.entry`), a shader package can orchestrate up to **`16` passes** sharing an `RGBA16F` `rt_*` render-target pool:
- **Single-pass uniform update**: `return { u_field = ... }`
- **Multi-pass `CustomShaderPass`**:
  `{ shader = "bloom", scale = 0.5, inputs = { u_vec = "rt_vec", u_blur = "rt_blur" }, uniforms = { u_gain = 1.4 }, output = "final" }` (`scale` in `[0.0625, 1.0]`).
- **Hybrid `CanvasPass` + `CustomShaderPass`**: combine Skia vector passes (`{ canvas = scene, output = "rt_vec" }`, see [lua-vector.md](lua-vector.md)) with downstream GLSL blur/bloom/post-FX passes in the same `passes[]` array.
- **Multi-outlet `exports{}`** (when `outputs` declares `> 1` port, e.g. `["final", "mask"]`):
  ```lua
  return {
    passes = { { shader = "luma_key", inputs = { u_input = "input_a" }, output = "rt_mask" } },
    exports = { final = "input_a", mask = "rt_mask" }
  }
  ```
  Downstream video tracks bind secondary ports directly via `tracks[].matte`:
  ```json
  "matte": { "from_effect": "fx_split_1", "port": "mask", "mode": "alpha" }
  ```
  `PlanCompiler` memoizes `EffectId -> NodeId` per frame, evaluating the multi-outlet effect **strictly once per frame** with zero-copy fan-out.
