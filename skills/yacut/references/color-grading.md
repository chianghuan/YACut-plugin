# YACut Color Grading & Chroma Key Reference

Measure-first workflow for chroma keying, opt-in CLAHE local contrast / dehaze (`builtin: "clahe"`), single-pass exposure/WB/Look LUT grading (`builtin: "color_grade"`), anti-flicker smoothing, and cross-shot LUT matching using bundled `.yafx` effects and `yacut color` telemetry.

---

## 1. Pipeline Order Rules

Color operations in linear working space are strictly order-sensitive (`asset.idt.lut` → `guide` Garbage Matte → `builtin/chroma_key.yafx` → `builtin: "clahe"` (optional) → `builtin: "color_grade"` → stylized `filters/*.yafx`):

1. **Camera IDT (`asset.idt.lut`)**: Runs **at decode** before clip effects. Use strictly for camera Log-to-working-space transforms (e.g. S-Log3/V-Log/C-Log → Rec.709 or ACEScg) with `output_transfer` / `output_primaries`.
2. **Garbage Matte (`guide: true` + `tracks[].matte`)**: Mask studio light stands, rigs, and uneven screen edges with a hidden `guide: true` matte track (see [draft-v1-cheat-sheet.md](draft-v1-cheat-sheet.md)) rather than over-pushing key thresholds.
3. **Chroma Key (`builtin/chroma_key.yafx`) MUST precede CLAHE and grading**: Key against unmodified camera/IDT signal. Running CLAHE or grading (`builtin: "color_grade"` or `builtin/levels.yafx`) beforehand shifts screen hue/saturation or local luma and breaks spill suppression.
4. **Local Contrast / Dehaze (`builtin: "clahe"`, optional)**: Opt-in **only** for hazy, foggy, underwater, or backlit low-local-contrast footage. Must run **after `builtin/chroma_key.yafx`** and **before `builtin: "color_grade"`** so local contrast is restored before WB, Log Levels, and Look LUTs. Do **not** enable on normal well-lit, high-contrast clips.
5. **Unified Grade & Look LUT (`builtin: "color_grade"`)**: Combine optional WB, Log Levels, and creative or shot-match `.cube` Look LUT in **one GPU pass** on clips, tracks, or `adjustment: true` tracks. `effects[]` array order defines execution order—place `builtin/chroma_key.yafx`, then optional `builtin: "clahe"`, then `builtin: "color_grade"`, and stylized filters (e.g. `filters/film_grain.yafx`) **after**. Standalone `builtin/levels.yafx` remains available when a `.yafx` filter is preferred.

| Stage | Mechanism | Use For | Never Use For |
| :--- | :--- | :--- | :--- |
| L3 decode | `asset.idt.lut` | Technical Log / gamut IDT | Creative looks or shot-matching |
| L2 pre-grade | `builtin/chroma_key.yafx` | Keying, despill, edge cleanup | Removing off-screen rigs (use Garbage Matte) |
| L2 / track / adjustment | `builtin: "clahe"` | Opt-in local contrast / dehaze on hazy, foggy, underwater, backlit clips | Normal well-lit high-contrast clips; before `chroma_key.yafx` or after `color_grade` |
| L2 / track / adjustment | `builtin: "color_grade"` | Single-pass WB + Log Levels + Look `.cube` LUT | Pre-keying adjustment before `builtin/chroma_key.yafx` |
| L2 standalone | `builtin/levels.yafx` | Standalone `.yafx` black/white, gamma, WB | Technical Log IDT linearization |

---

## 2. Measure-First Workflow (Never Guess Numbers)

### A. Bundled Effect Layout & Discovery
Bundled `.yafx` packages under `share/yacut/effects/` (or repo `assets/effects/`) are organized into 4 directories: `builtin/` (core engineering tools like `chroma_key.yafx`, `levels.yafx`), `filters/` (stylized filters), `transitions/`, and `generators/`. Never invent parameter names or bounds—inspect bundled `.yafx` schemas first:
```bash
yacut effect list --json
yacut effect inspect <path_or_id> --json
```

### B. Chroma Key (`builtin/chroma_key.yafx`)
```bash
yacut color analyze <media> --chroma-key --json
```
- Bind `suggested_chroma_key` (`key_color`, `similarity`, `smoothness`, `despill`) to `params.effects.<key_id>.args`.
- Use `edge_erode` and `feather` sparingly for edge cleanup; add a `guide: true` Garbage Matte for rigs or corner falloff.

### C. Local Contrast / Dehaze (`builtin: "clahe"`, Opt-In)

Use **only** when footage is hazy, foggy, underwater, or backlit with flat local contrast—**do not** enable on normal well-lit, high-contrast clips. Attach `{ "id": "fx_clahe", "builtin": "clahe" }` in L2 `effects[]` **after `builtin/chroma_key.yafx`** and **before `builtin: "color_grade"`** (`"builtin"` is mutually exclusive with `"asset"`, and `"clahe"` takes **no `"lut"`**):

```json
{
  "effects": [
    { "id": "fx_key", "asset": "chroma_key" },
    { "id": "fx_clahe", "builtin": "clahe" },
    { "id": "fx_grade", "builtin": "color_grade", "lut": "lut_match" }
  ],
  "params": {
    "effects": {
      "fx_clahe": {
        "args": { "clip_limit": 2.0, "tiles_x": 8, "tiles_y": 8, "strength": 0.5, "global_blend": 0.25 }
      }
    }
  }
}
```

- **L1 `params.effects.<id>.args` (all optional; all support clip-local ms keyframes)**:
  - `clip_limit` (`f64`, default `2.0`, `[1.0, 10.0]`)
  - `tiles_x` / `tiles_y` (`i64`, default `8` / `8`, `[2, 16]`)
  - `strength` (`f64`, default `0.5`, `[0.0, 1.0]`; `<= 0` short-circuits 0 passes)
  - `global_blend` (`f64`, default `0.25`, `[0.0, 1.0]`; keep `>= 0.20` on video to suppress local luminance pumping while staying deterministic for random seek)

### D. Unified Single-Pass Grading (`builtin: "color_grade"`)

Declare any `.cube` Look LUT in L3 `assets` as a relative POSIX path, attach `{ "id": "fx_grade", "builtin": "color_grade", "lut": "<lut_asset>" }` in L2 `effects[]`, and drive parameters via L1 `params.effects.<id>.args`:

```json
{
  "assets": { "lut_match": { "path": "work/b_to_a.cube" } },
  "tracks": [{
    "id": "v1", "kind": "video",
    "clips": [{
      "id": "c1", "type": "video", "asset": "a1", "timeline": { "start": 0, "end": 5000 },
      "effects": [
        { "id": "fx_key", "asset": "chroma_key" },
        { "id": "fx_grade", "builtin": "color_grade", "lut": "lut_match" },
        { "id": "fx_grain", "asset": "film_grain" }
      ]
    }]
  }],
  "params": {
    "effects": {
      "fx_grade": {
        "args": { "wb_gain": [1.02, 1.0, 0.96], "in_black": 0.02, "in_white": 0.96, "gamma": 1.05, "lut_space": "srgb", "lut_intensity": 0.85 }
      }
    }
  }
}
```

- **Mutually exclusive**: `"builtin"` and `"asset"` cannot both be set on the same effect entry. Omit `"lut"` for WB/Levels-only grading.
- **Zero-overhead skipping**: WB, Log Levels, and Look LUT are independently optional; unset/identity steps are skipped, and an all-identity node short-circuits (0 passes).
- **L1 `args` (all optional; numeric/`vec3` args accept clip-local ms keyframes)**:
  - `wb_gain` (`vec3`, default `[1, 1, 1]`)
  - `in_black` (`0.0`), `in_white` (`1.0`), `gamma` (`1.0`), `out_black` (`0.0`), `out_white` (`1.0`)
  - `lut_space` (`"srgb"` default | `"bt709"` | `"acescct"` | `"linear"`), `lut_intensity` (`1.0`, `[0, 1]`), `intensity` (`1.0`, `[0, 1]`)

### E. Auto Exposure, White Balance & Anti-Flicker
```bash
yacut color analyze <media> [--keyframes] --json
```
- **Static shot**: Bind `suggested_levels` (`in_black`, `in_white`, `gamma`, `wb_gain`) to `params.effects.<grade_id>.args` on `builtin: "color_grade"` (or standalone `builtin/levels.yafx`).
- **Drifting exposure / flicker**: Pass `--keyframes` and bind the smoothed L1 `keyframes` (`in_black`, `in_white`, `gamma`, `wb_gain`, clip-local ms).

### F. Cross-Shot / Reference Match (`.cube` LUT)
```bash
yacut color match <src> --ref <ref> -o work/b_to_a.cube [--strength 0.85] --json
```
- Writes a relative POSIX `.cube` LUT under `--resource-root`. Register it in L3 `assets` and reference it via `"lut"` on `builtin: "color_grade"`—combining shot-match LUT + WB/Levels in a single pass (never `asset.idt.lut`).

### G. Natural-Language Creative Looks (No `.cube` / No Reference)
When the user requests a mood ("teal & orange", "faded film", "Japanese airy") with neither a `.cube` nor a reference image/shot, escalate in 3 steps:
1. **Normalize first**: Run `yacut color analyze` + `builtin: "color_grade"` if the raw clip is flat, dark, or color-cast (lift `out_black` slightly for faded blacks, nudge `wb_gain` for warmth/coolness).
2. **Bundled stylized filters**: Inspect and layer `filters/cinema_grade.yafx` (plus optional `filters/film_grain.yafx`, `filters/vignette.yafx`, or `filters/soft_glow.yafx`) downstream of `color_grade`.
3. **Custom GLSL look**: Only when bundled filters cannot express the requested split-toning or custom RGB curve, load [glsl-shaders.md](glsl-shaders.md) and author a lightweight body-only `.yafx` filter, then verify with `inspect-video`.

---

## 3. Targeted Visual Verification (`inspect-video`)

Use targeted inspection rather than full-frame guesswork (see [inspect/video-inspect.md](inspect/video-inspect.md)):

- **Chroma Key**: Render `--crop` close-ups on hair and shoulders over the background plate:
  - *Green/blue spill* → raise `despill`.
  - *Background residue* → raise `similarity` (or add Garbage Matte if localized).
  - *Foreground holes* → lower `similarity` or isolate with a Garbage Matte.
- **Grading, CLAHE & Match**: Inspect adjacent cuts via `--contact-sheet`: verify shadows aren't crushed, highlights aren't clipped, skin tones stay natural, CLAHE shows no haloing or pumping (keep `global_blend >= 0.20`), and consecutive timestamps show no luminance pumping.

---

## 4. Anti-Pattern Redlines

- **No Blind Trial Loops**: Never guess RGB, `key_color`, or log/levels numbers over 5+ trial renders—measure with `yacut color analyze` / `yacut color match` first.
- **No Unsmoothed Exposure Jumps**: Never author unsmoothed per-frame exposure keyframes that cause luminance pumping; use `--keyframes` smoothed curves.
- **No Blanket CLAHE or Misordered Pipeline**: Never enable `builtin: "clahe"` on normal well-lit high-contrast clips, and never place it before `chroma_key.yafx` or after `color_grade`.
- **No IDT / Look LUT Mixing**: Never put a Look or `color match` `.cube` in `asset.idt.lut`, and never grade before `chroma_key.yafx`.
- **No Invented Params**: Always confirm exact `.yafx` param names and defaults via `yacut effect list` / `yacut effect inspect`.
