# YACut Skill Parity Audit & Compression Baseline (2026-12-31)

Comprehensive ground-truth audit of `skills/yacut-editor/` (and upstream `YACut-craft`) against `YACut-cli` (`41f8010`), paired with an OpenFilm Skill CI quality-gate benchmark.

---

## 1. Scope

- **CLI & Draft v1 Parity**: All `yacut` subcommands/flags (`probe`, `validate`, `inspect-video`, `audio analyze`/`at`, `extract-audio`, `export`, `preview`, `effect check`, `doctor`, `presets`) and `src/yacut/draft/` schema/validator rules.
- **Effects, Lua 5.4, GLSL & Track Matte Parity**: `src/yacut/effect/` (`package.json` vs `manifest.json`, Body-Only & Full GLSL 450, UBO reflection, Lua 5.4 4-module DSL, `CanvasPass`, multi-outlet `outputs[]`/`exports{}`, `tracks[].matte`/`guide`/`adjustment`).
- **Automated Skill Quality Gate**: Introduced zero-dependency `scripts/check-skills.mjs` (`npm run check:skills`) inspired by OpenFilm's skill test suite.

---

## 2. False Promises & Mismatches Fixed

| Area | Issue Found | Resolution |
| :--- | :--- | :--- |
| **`clip.words[]` schema** | `audio-inspect.md` implied external `.asr.json` (`"word"`) worked inline in `clip.words[]`, which fails `validate`. | Explicitly documented that external `.asr.json` accepts `"word"` or `"text"`, whereas inline Draft v1 `clip.words[]` strictly requires `"text"`. |
| **Effect packing & MSL claim** | Skill exposed `yacut effect pack` and claimed cross-platform `.metal` generation (disabled on Windows/Linux builds). | Removed all Agent-facing `effect pack` mentions; Agents exclusively author **plaintext bare directories (`package.json`)** validated via `yacut effect check`. |
| **`package.json` vs `manifest.json`** | Shorthands (`bounds_padding: 24`, path-string `entry_shader`, omitting `script.engine`) fail in `manifest.json`. | Standardized on **`package.json`** with 3 copy-paste minimal plaintext templates (inline `glsl_source`, `shaders/main.frag`, `scripts/main.lua` + `assets/*.svg`). |
| **Body-Only GLSL samplers** | Omitted `textures[]` injection rules were undocumented. | Documented defaults: `filter` → `u_input` (fallback `u_tex_a`), `transition` → `u_tex_a` + `u_tex_b`, `generator` → none. |
| **Non-preinstalled `.yafx` tables** | `presets-and-effects.md` listed 6 test-fixture `.yafx` files as if globally pre-installed. | Removed fixture tables; renamed to `presets.md` (with omitted-`--preset` default `web_compat_h264` and CLI overrides) and added `yacut effect check <path> --json` discovery guidance. |
| **Draft v1 & CLI constraints** | Missing `inspect-video` mutual exclusions, `animators[].easing` forbidding `"handles"`, `margin_x/y [0, 0.49]`, `params[].type` `"bignumber"`/`"json"` rules, `params.clips` `graphic`/`audio` scope, full `text_style` layout/`spans[]`/`animators[]`, font diagnostics, and top-level `yacut --help` drift. | Synced all constraints into `references/` and aligned `yacut --help` in `YACut-cli` (`cmd_info.cpp`, `41f8010`). |

---

## 3. Structural Split, Compression & Quality-Gate Results

- **Clean Reference Split**:
  - Split `lua-vector-and-shaders.md` into **`references/glsl-shaders.md`** (`8.05 KiB`) and **`references/lua-vector.md`** (`8.50 KiB`, cross-linked for hybrid `CanvasPass` + GLSL post-FX).
  - Refactored `presets-and-effects.md` → **`references/presets.md`** (`4.38 KiB`), indexed in Step 5 and Step 8 of `SKILL.md`.
- **High-Density Compression (Zero Rule/Threshold Loss)**:
  - **Total `skills/yacut-editor/` (`26` `.md` files)**: `194.9 KiB` → **`138.63 KiB`** (`-28.9%`)
  - `SKILL.md`: `13.83 KiB` → **`10.50 KiB`** (`10,747 B`, 108 lines; frontmatter `description` `755` → `384` chars)
  - `references/draft-v1-cheat-sheet.md`: `19.35 KiB` → **`11.92 KiB`** (`-38.4%`)
  - `references/craft/aesthetic-guardrails.md`: `15.83 KiB` → **`8.42 KiB`** (`-46.8%`)
  - `references/craft/pacing-and-storyboard.md`: `19.41 KiB` → **`11.41 KiB`** (`-41.2%`)
  - `references/craft/templates/*.md` (6 files): `42.61 KiB` → **`29.02 KiB`** (`-31.9%`)
  - `references/long-form-scale.md`: `8.75 KiB` → **`5.85 KiB`** (`-33.1%`)
- **Automated Quality Gate (`npm run check:skills`)**:
  - **`0 error(s), 0 warning(s)`** (exit `0`)
  - Frontmatter safety OK, `SKILL.md` within `14 KiB` budget, **`25/25`** reference docs reachable (`0` dead links), **`0`** cross-file DRY warnings across 26 files, **`9/9`** `references/craft/` files byte-for-byte synced with `YACut-craft` (`2c07587`).
  - Verified natural placement of all 8 domain consensus keyword groups (`NLE`, `Skia`, `GLSL / shader`, `LUFS`, `ACEScg / OCIO / HDR / Log`, `Track Matte`, `J-cut / L-cut`, `WSOLA`).

---

## 4. Future Backlog: Context & Multimodal Payload Slimming

To keep long multi-turn editing sessions fast and token-efficient:
1. **Contact-Sheet Resolution & JPEG Budget**: Tune `inspect-video --contact-sheet` default cell resolution and JPEG quality specifically for VLM readability vs. image-token cost.
2. **One-Read Timecode Notes Reuse**: Standardize writing compact text timecode notes after reading a contact sheet once (never re-reading identical sheets across turns) and re-inspecting **only affected timestamps** on edit iterations.
3. **Subagent Isolation for Media Triage & Verification**: Offload heavy multimodal inspection (contact sheets, raw word-level ASR, and visual veto verification) to short-lived subagents that return structured text/JSON summaries so heavy images and raw transcripts do not accumulate in the main editing context.
