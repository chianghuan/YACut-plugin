---
name: yacut-editor
description: Edit, analyze, inspect, transcribe, plan, validate, preview, and export multi-track video, audio, rich-text titles, word-level subtitles, color-managed HDR/Log footage, Track Mattes / adjustment layers, Lua 5.4 vector graphics, and plaintext/packed .yafx GPU effects/transitions using the local YACut CLI (`yacut`), with built-in editorial craft guardrails, storyline/pacing choreography, industry editing templates, scene/static-range/black-frame detection, BPM/beat/drop & mix diagnostics. Use whenever the user asks to cut, trim, merge, speed-change, subtitle, grade, add transitions, motion graphics, mattes, or text animations, plan an Edit Script, inspect/fix a YACut Draft v1 JSON, or analyze video scenes, audio loudness/BPM/beats, or mix balance.
license: MIT
compatibility: Requires the local `yacut` CLI binary on PATH (installed separately from https://github.com/chianghuan/YACut-cli). Works offline on macOS, Linux, and Windows with terminal execution access.
metadata:
  author: Jiang Huan
  version: "1.2.0"
  repository: https://github.com/chianghuan/YACut-plugin
  engine_repository: https://github.com/chianghuan/YACut-cli
---

# YACut Video Editor Skill

Drive the local `yacut` CLI for deterministic, color-managed, multi-track video/audio editing via **YACut Draft v1 JSON** paired with bundled editorial craft guides (`references/craft/`).

> **Core Principle**: Route by scale (**Fast-Path** vs. **Full Director SOP**), triage media **Text/ASR/Scene-first** before targeted visual sheets, validate offline, verify representative frames & audio mix against veto gates, and **stop at YACut Review Deck—never run `yacut export` unless the user explicitly asks to export**.

---

## Standard Editing Workflow

### Step 1 — Environment Check & Workflow Routing

```bash
yacut doctor --json
yacut presets --json
```

- **If `yacut` is missing on `PATH`**: Stop and ask the user to install it from [YACut.CLI](https://github.com/chianghuan/YACut-cli). Never run remote `curl | sh` installers without consent.
- **Route Depth**:
  - **Long-Form Gate**: Any clip `> 5 min`, cumulative speech `> 10 min`, or `> 25` planned clips → also load **[references/long-form-scale.md](references/long-form-scale.md)**.
  - **Fast-Path**: `<= 3` clips AND `<= 3 min` total raw footage AND explicit instructions → load **[references/craft/aesthetic-guardrails.md](references/craft/aesthetic-guardrails.md)**, write a 5–8 line Mini Edit Plan, and build `draft.json`.
  - **Full Director SOP**: `> 3` clips OR `> 3 min` footage OR open-ended creative edit → load **[references/craft/aesthetic-guardrails.md](references/craft/aesthetic-guardrails.md)** + **[references/craft/pacing-and-storyboard.md](references/craft/pacing-and-storyboard.md)** + **at most 1 matching template** below (optional—for Template-Free, Chronological Clean Assembly, Unmatched, or Hybrid edits, skip `templates/*.md` and follow `pacing-and-storyboard.md` §1.5):

| Content Type | 中文场景 | Template Reference | Primary Editorial Driver |
| :--- | :--- | :--- | :--- |
| **Talking-Head / Knowledge** | 口播快剪 | [references/craft/templates/talking-head.md](references/craft/templates/talking-head.md) | Spoken clarity, dead-air pruning, punch-in/B-roll, clean subtitles |
| **9:16 Vertical Montage / Reel** | 9:16 竖屏混剪 | [references/craft/templates/vertical-reel.md](references/craft/templates/vertical-reel.md) | 2 s hook, beat-synced cuts, 3-Zone Framing, `9:16` safe zones |
| **Narrative / Travel Vlog** | Vlog 叙事 | [references/craft/templates/vlog.md](references/craft/templates/vlog.md) | Story arc, chapter curation, live room tone, J/L cuts, Turn Quiet Drop |
| **Brand Film / Product Promo** | 品牌宣传片 | [references/craft/templates/brand-promo.md](references/craft/templates/brand-promo.md) | Problem-to-solution arc, hero framing, disciplined palette, steady CTA |
| **Tutorial / Screencast** | 教程录屏 | [references/craft/templates/tutorial-screencast.md](references/craft/templates/tutorial-screencast.md) | Outcome-first hook, `>= 1080p` UI clarity, `static_ranges` speed-up |
| **Commentary / Recap Mix** | 解说混剪 | [references/craft/templates/commentary-recap.md](references/craft/templates/commentary-recap.md) | Punctuated VO interleaved with original-audio peaks & 3-layer ducking |

### Step 2 — Text/ASR/Scene-First Media Funnel

Load **[references/inspect/audio-inspect.md](references/inspect/audio-inspect.md)** and **[references/inspect/video-inspect.md](references/inspect/video-inspect.md)** for full flags, JSON schemas, and `.asr.json` format (also route standalone video/audio inspection requests directly to those two references):

1. **L0 Batch Scan**: Run `yacut probe <file> --json`, `yacut inspect-video <file> --detect-scenes --json` (`scenes[]`, `static_ranges[]`, `black_frames[]`), and `yacut audio analyze <file> --json` (add `--beats --json` on BGM for `estimated_bpm`, `beat_timestamps_ms`, `energy_drops_ms`). Drop `< 1.5 s` misfires immediately.
2. **L1 Speech & Subtitles**: Reuse existing `.srt`/`.vtt`/`.ass`/`.asr.json` first; otherwise extract `16 kHz` WAV via `yacut extract-audio <file> -o work/clip_16k.wav --preset audio_asr_16k_wav --json` and transcribe directly into `.asr.json` using your multimodal audio perception (never search for local `whisper` CLIs; if audio input is unavailable, cut from silence windows and ask the user for transcript text).
3. **L2 Targeted Visual Sampling**: Run `yacut inspect-video <file> -o work/sheet.jpg --contact-sheet auto --by-scene --max-cells 16 --format jpg --json` (or `3x2`/`3x3` for single takes) only on shortlisted clips.

### Step 3 — Edit Plan & Engineering Budget Check

Write a Mini Edit Plan (Fast-Path) or Standard Edit Script (Full Director SOP), verifying:
- **Source budget**: `source.in + (timeline.end - timeline.start) * speed <= asset_duration_ms` (plus handle margin for `layout: "handle"` transitions).
- **Breath margins**: `40–80 ms` on waveform silence cuts; `80–120 ms` pre / `150–220 ms` post on ASR word cuts, plus `15–30 ms` `fade_in`/`fade_out`.
- **Mix**: Level dialogue via `volume = 10 ^ ((target_lufs - measured_lufs) / 20)`; duck BGM cleanly (`0.05–0.10` under speech with `< 0.8 s` hysteresis; `0.40–0.70` on visual-only sections).

### Step 4 — Declarative Draft v1 Authoring

Load only what this edit needs:
- **[references/draft-v1-cheat-sheet.md](references/draft-v1-cheat-sheet.md)**: Load when authoring `draft.json` (L3/L2/L1, `graphic`, `matte`/`guide`/`adjustment`, `text_style`, keyframes).
- **[references/glsl-shaders.md](references/glsl-shaders.md)** / **[references/lua-vector.md](references/lua-vector.md)**: **Only when authoring custom GLSL shaders or Lua 5.4 vector graphics/charts**—YACut embeds **glslang + SPIRV-Cross + Lua 5.4 + Skia**, letting you write custom transitions, filters, multi-pass HDR bloom, procedural charts, HUDs, and multi-outlet mattes from scratch whenever creative needs go beyond standard cuts/titles.
- **[references/recipes.md](references/recipes.md)**: Lazy-load **at most 1 matching recipe** under `references/recipes/*.md`. When iterating, patch **only L1 `params`**.

### Step 5 — Offline Validation & Auto-Repair

```bash
yacut validate draft.json --resource-root . --workflow sdr_rec709 --preset youtube_1080p_sdr --json
```

Fix every `error` (and actionable `warning`) in `data.issues[]` via RFC 6901 JSON Pointer `path` until `ok: true` (exit `0`). For non-default HDR/Log/Alpha/mezzanine workflows or preflight compatibility rules, load **[references/presets.md](references/presets.md)**.

### Step 6 — Representative Composition & Audio Self-Check

Use **[references/inspect/video-inspect.md](references/inspect/video-inspect.md)** and **[references/inspect/audio-inspect.md](references/inspect/audio-inspect.md)** (do not poll transition boundary frames):
- **Visual**: Render 1 scene-aware or targeted contact sheet (`--contact-sheet auto --by-scene` or `--contact-sheet <C>x<R> --at <t1,t2,...>`); add `--safe-area`, `--show-bounds --json`, `--crop`, or `--onion` only when diagnosing a specific layout/motion issue.
- **Audio Mix**: Run `yacut audio analyze draft.json --resource-root . --waveform work/mix_waveform.png --json` (`unexpected_silent_ranges`, `lra_lu`) and `yacut audio at draft.json --resource-root . --at <t1,t2,...> --window-ms 100 --json` (`clipping_risk`, `silent_gap`, `track_rms_db`).
- Check against [references/craft/aesthetic-guardrails.md](references/craft/aesthetic-guardrails.md) Section 6 Veto Checklist; patch failing L1 `params` and re-check only the affected timestamp.

### Step 7 — YACut Review Deck Delivery *(Default Stopping Point — Do NOT Auto-Export)*

Once Step 5 & Step 6 pass, **open or refresh YACut Review Deck and STOP**—never run `yacut export` unless explicitly asked.
- **Load only in Step 7**: **[references/review-deck.md](references/review-deck.md)** for host delivery (`open_preview` MCP vs. `yacut preview open --static-html <SKILL_DIR>/assets/preview.html`, `state.loaded` check) and the review-note feedback loop (`x = normX - 0.5, y = normY - 0.5`, patch → validate → reload → clear).

### Step 8 — Explicit-Only Final Export (`yacut export`)

Run **only** when the user explicitly confirms export after previewing or explicitly requested a rendered file:

```bash
yacut export draft.json -o out/final.mp4 --resource-root . --workflow sdr_rec709 --preset youtube_1080p_sdr --json
```

- **Choosing `--workflow` / `--preset`**: Load **[references/presets.md](references/presets.md)** (and `yacut presets --json`) for SDR/HDR, ProRes/alpha, audio-only, loudness, and FPS inheritance rules.
- Optional overrides: `--width`/`--height`, `--fps <N|N/D>`, `--bitrate`, `--in`/`--out`, `--no-video`/`--no-audio`, `--cpu`, `--subtitles <burn|soft|none>`, `--subtitle-codec <auto|mov_text|srt|ass|vtt>`, `--subtitle-sidecar <none|srt|vtt|ass>`, `--subtitle-tracks <ids>`.
- Run `yacut probe out/final.mp4 --json` afterward to verify resolution, FPS, duration, codec, and audio streams.

---

## CLI Exit Codes & Critical Guardrails

**Exit Codes**: `0` OK (`data` or final `export` JSONL `event == "result"`) · `1` runtime/IO/codec error (try `--cpu`) · `2` invalid CLI args/preset · `3` validation/preflight error (fix `issues[]`) · `4` cancelled.

1. **Relative POSIX Paths Only**: All `assets` and `idt.lut` paths must be relative POSIX from `--resource-root` (no `/`, `\`, `C:`, or `content://`); unpacked bare effect dirs must stay inside `--resource-root` and contain `manifest.json` or `package.json`.
2. **Three Time Coordinate Systems** (monotonically non-decreasing `t`): `clips[].timeline` = **timeline ms**; `params.clips.*` (incl. `vector_style`/`graphic` `args`), `params.tracks.*`, & clip filter `params.effects.*` = **clip-local ms**; transition `params.effects.<tr_id>.args.*` only = **normalized `[0.0, 1.0]`**.
3. **Omit `source.out` & Respect L1/L2 Boundaries**: Specify only `"source": { "in": <ms> }`; never put `canvas.fps` (use `--workflow` or `export --fps`), `volume`/`scale`/`opacity` on L2 clips, or `.yafx` filters in L1 `spans[]` (use L2 `clip.effects[]` `[start, end)`).
4. **Center-Anchor Scaling & Linear `volume`**: `scale`/`rotation`/`flip_*` pivot around `(anchor_x, anchor_y)` (default `(0.5, 0.5)`); `volume` is linear amplitude (`1.0 = 0 dB`, `0.50 ≈ -6 dB`, `0.10 = -20 dB`). See [references/draft-v1-cheat-sheet.md](references/draft-v1-cheat-sheet.md) for full schema, font fallback, and color preflight rules.
5. **Never Overwrite Source Media & Never Auto-Export**: Always write outputs to dedicated paths and stop at Review Deck unless export was explicitly requested.

---

## Reference Documentation

- **[references/review-deck.md](references/review-deck.md)** — Multi-host Review Deck delivery (`open_preview` / `yacut preview open`), `state.loaded` checks, and annotation coordinate mapping.
- **[references/inspect/video-inspect.md](references/inspect/video-inspect.md)** — Visual perception (`probe`, `--detect-scenes`, `--contact-sheet auto --by-scene`, `--safe-area`, `--show-bounds`, `--crop`, `--onion`).
- **[references/inspect/audio-inspect.md](references/inspect/audio-inspect.md)** — Audio perception (`audio analyze --beats` / `--waveform`, `extract-audio` ASR WAV → `.asr.json`, `audio at` mix snapshots).
- **[references/craft/aesthetic-guardrails.md](references/craft/aesthetic-guardrails.md)** & **[references/craft/pacing-and-storyboard.md](references/craft/pacing-and-storyboard.md)** — Editorial guardrails, Director Funnel, mixing rules, and 6 genre templates under `references/craft/templates/*.md`.
- **[references/craft/motion-and-chart-design.md](references/craft/motion-and-chart-design.md)** — Optional design guide for `type: "graphic"` charts, counters, info-cards, 1080p type ladder, and 3-tier spring physics.
- **[references/draft-v1-cheat-sheet.md](references/draft-v1-cheat-sheet.md)** — Draft v1 schema, L3/L2/L1 rules, animation syntax, and `validate` error codes.
- **[references/presets.md](references/presets.md)** — Workflow/export preset decision guide, CLI overrides (`--width`/`--height`/`--fps`/`--bitrate`), and preflight rules.
- **[references/glsl-shaders.md](references/glsl-shaders.md)** — Plaintext `package.json` GLSL shaders (Body-Only / Full 450), multi-pass HDR bloom/post-FX, multi-outlet `outputs[]`/`exports{}`, and `yacut effect check`.
- **[references/lua-vector.md](references/lua-vector.md)** — Plaintext `package.json` Lua 5.4 4-module vector DSL (`canvas`/`svg`/`text`/`anim`), procedural charts/HUDs, `CanvasPass`, and `yacut effect check`.
- **[references/long-form-scale.md](references/long-form-scale.md)** — Chunked ASR (`> 5 min`), subagent isolation (`> 10 min` speech), and Python `build_draft.py` (`> 25` clips).
- **[references/recipes.md](references/recipes.md)** — Lazy-load index for modular Draft v1 recipes (`references/recipes/*.md`).
