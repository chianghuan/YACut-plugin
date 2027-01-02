---
name: yacut
description: "Deterministic local NLE video/audio editor powered by the `yacut` CLI: cut, trim, speed-change, grade HDR/Log/ACEScg footage, CLAHE dehaze / local contrast, Chroma Key and shot-match LUTs, author word-level subtitles, Track Mattes, Lua 5.4 + Skia vector graphics, and plaintext GLSL shaders, analyze scenes and LUFS/BPM mix balance, preview in Review Deck, and export via Draft v1 JSON with built-in editorial craft guardrails and genre templates."
license: MIT
compatibility: Requires the local `yacut` CLI binary on PATH (installed separately from https://github.com/chianghuan/YACut-cli). Works offline on macOS, Linux, and Windows with terminal execution access.
metadata:
  author: Jiang Huan
  version: "1.2.0"
  repository: https://github.com/chianghuan/YACut-plugin
  engine_repository: https://github.com/chianghuan/YACut-cli
---

# YACut Video Editor Skill

Drive the local `yacut` NLE CLI for deterministic, color-managed (SDR / HDR / Log / ACEScg / OCIO), multi-track editing via **YACut Draft v1 JSON** paired with bundled editorial craft guides (`references/craft/`).

> **Core Principle**: Route by scale (**Fast-Path** vs. **Full Director SOP**), triage media **Text/ASR/Scene-first** before targeted visual sheets, validate offline, verify representative frames & ITU-R BS.1770 LUFS audio mix against veto gates, and **stop at YACut Review Deck—never run `yacut export` unless the user explicitly asks to export**.

---

## Standard Editing Workflow

### Step 1 — Environment Check & Workflow Routing

```bash
yacut doctor --json
yacut presets --json
```

- **If `yacut` is missing on `PATH`**: Stop and ask the user to install it from [YACut.CLI](https://github.com/chianghuan/YACut-cli). Never run remote `curl | sh` installers without consent.
- **Route Depth**:
  - **Long-Form Gate**: Any clip `> 5 min`, cumulative speech `> 10 min`, or `> 25` planned clips → load **[references/long-form-scale.md](references/long-form-scale.md)**.
  - **Fast-Path**: `<= 3` clips AND `<= 3 min` total raw footage AND explicit instructions → load **[references/craft/aesthetic-guardrails.md](references/craft/aesthetic-guardrails.md)**, write a 5–8 line Mini Edit Plan, and build `draft.json`.
  - **Full Director SOP**: `> 3` clips OR `> 3 min` footage OR open-ended creative edit → load **[references/craft/aesthetic-guardrails.md](references/craft/aesthetic-guardrails.md)** + **[references/craft/pacing-and-storyboard.md](references/craft/pacing-and-storyboard.md)** + **at most 1 matching template** below (for Template-Free, Chronological, Unmatched, or Hybrid edits, skip `templates/*.md` and follow `pacing-and-storyboard.md` §1.5):

| Content Type | 中文场景 | Template Reference | Primary Editorial Driver |
| :--- | :--- | :--- | :--- |
| **Talking-Head / Knowledge** | 口播快剪 | [references/craft/templates/talking-head.md](references/craft/templates/talking-head.md) | Spoken clarity, dead-air pruning, punch-in/B-roll, clean subtitles |
| **9:16 Vertical Montage / Reel** | 9:16 竖屏混剪 | [references/craft/templates/vertical-reel.md](references/craft/templates/vertical-reel.md) | 2 s hook, beat-synced cuts, 3-Zone Framing, `9:16` safe zones |
| **Narrative / Travel Vlog** | Vlog 叙事 | [references/craft/templates/vlog.md](references/craft/templates/vlog.md) | Story arc, chapter curation, live room tone, J/L-cuts, Turn Quiet Drop |
| **Brand Film / Product Promo** | 品牌宣传片 | [references/craft/templates/brand-promo.md](references/craft/templates/brand-promo.md) | Problem-to-solution arc, hero framing, disciplined palette, steady CTA |
| **Tutorial / Screencast** | 教程录屏 | [references/craft/templates/tutorial-screencast.md](references/craft/templates/tutorial-screencast.md) | Outcome-first hook, `>= 1080p` UI clarity, `static_ranges` speed-up |
| **Commentary / Recap Mix** | 解说混剪 | [references/craft/templates/commentary-recap.md](references/craft/templates/commentary-recap.md) | Punctuated VO interleaved with original-audio peaks & 3-layer ducking |

### Step 2 — Text/ASR/Scene-First Media Funnel

Load **[references/inspect/audio-inspect.md](references/inspect/audio-inspect.md)** and **[references/inspect/video-inspect.md](references/inspect/video-inspect.md)** for full flags, JSON schemas, and `.asr.json` format (also route standalone media inspection requests directly to these two references):

1. **L0 Batch Scan**: Run `yacut probe <file> --json`, `yacut inspect-video <file> --detect-scenes --json` (`scenes[]`, `static_ranges[]`, `black_frames[]`), and `yacut audio analyze <file> --json` (add `--beats --json` on BGM for `estimated_bpm`, `beat_timestamps_ms`, `energy_drops_ms`). Drop `< 1.5 s` misfires immediately.
2. **L1 Speech & Subtitles**: Reuse existing `.srt`/`.vtt`/`.ass`/`.asr.json` first; else extract `16 kHz` WAV via `yacut extract-audio <file> -o work/clip_16k.wav --preset audio_asr_16k_wav --json` and transcribe directly into `.asr.json` using your multimodal audio perception (never search for local `whisper` CLIs).
3. **L2 Targeted Visual Sampling**: Run `yacut inspect-video <file> -o work/sheet.jpg --contact-sheet auto --by-scene --max-cells 16 --format jpg --json` only on shortlisted clips.

### Step 3 — Edit Plan & Engineering Budget Check

Write a Mini Edit Plan (Fast-Path) or Standard Edit Script (Full Director SOP), verifying:
- **Source budget**: `source.in + (timeline.end - timeline.start) * speed <= asset_duration_ms` (plus handle margin for `layout: "handle"` transitions; WSOLA pitch preservation enabled by default).
- **Breath margins & J/L-cuts**: `40–80 ms` on waveform silence cuts; `80–120 ms` pre / `150–220 ms` post on ASR word cuts, plus `15–30 ms` `fade_in`/`fade_out`.
- **Mix**: Level dialogue via `volume = 10 ^ ((target_lufs - measured_lufs) / 20)` (ITU-R BS.1770 LUFS); duck BGM cleanly (`0.05–0.10` under speech with `< 0.8 s` hysteresis; `0.40–0.70` on visual-only sections).

### Step 4 — Declarative Draft v1 Authoring

Load only what this edit needs:
- **[references/draft-v1-cheat-sheet.md](references/draft-v1-cheat-sheet.md)**: Load when authoring `draft.json` (L3/L2/L1 layers, `graphic`, Track Matte `matte`/`guide`/`adjustment`, `text_style`, keyframes). Always set a concise, meaningful `name` on every track in `tracks[]` (in the user's language, e.g. `"主画面"`, `"动效图表"`, `"旁白"`, `"中文字幕"`) so the timeline is immediately readable in Review Deck.
- **[references/color-grading.md](references/color-grading.md)**: **Only when chroma keying, CLAHE dehaze / local contrast (hazy, foggy, underwater, backlit), exposure/WB grading, anti-flicker smoothing, or shot-matching LUTs**—covers measure-first `yacut color analyze` / `yacut color match`, opt-in `builtin: "clahe"`, single-pass `builtin: "color_grade"` (WB + Log Levels + `.cube` Look LUT), strict pipeline order (`chroma_key.yafx` → `clahe` → `color_grade`/`levels.yafx`, `guide` Garbage Matte, `asset.idt.lut` vs Look LUT), and bundled `.yafx` discovery via `yacut effect list` / `yacut effect inspect`.
- **[references/glsl-shaders.md](references/glsl-shaders.md)** / **[references/lua-vector.md](references/lua-vector.md)** (+ **[references/craft/motion-and-chart-design.md](references/craft/motion-and-chart-design.md)** for charts/KPIs/callouts): **Only when authoring custom GLSL shaders or Lua 5.4 + Skia vector graphics**—YACut embeds **glslang + SPIRV-Cross + Lua 5.4 + Skia**, letting you author custom transitions, filters, multi-pass HDR bloom, procedural charts, HUDs, and multi-outlet Track Mattes from scratch as plaintext `package.json` directories validated with `yacut effect check`.
- **[references/recipes.md](references/recipes.md)**: Lazy-load **at most 1 matching recipe** under `references/recipes/*.md`. When iterating, patch **only L1 `params`**.

### Step 5 — Offline Validation & Auto-Repair

```bash
yacut validate draft.json --resource-root . --workflow sdr_rec709 --preset youtube_1080p_sdr --json
```

Fix every `error` (and actionable `warning`) in `data.issues[]` via RFC 6901 JSON Pointer `path` until `ok: true` (exit `0`). For non-default HDR/Log/ACEScg/Alpha/mezzanine workflows or preflight compatibility rules, load **[references/presets.md](references/presets.md)**.

### Step 6 — Representative Composition & Audio Self-Check

Use `video-inspect.md` and `audio-inspect.md` (do not poll transition boundary frames):
- **Visual**: Render 1 scene-aware or targeted contact sheet (`--contact-sheet auto --by-scene` or `--contact-sheet <C>x<R> --at <t1,t2,...>`); add `--safe-area`, `--show-bounds --json`, `--crop`, or `--onion` only for targeted diagnosis.
- **Audio Mix**: Run `yacut audio analyze draft.json --resource-root . --waveform work/mix_waveform.png --json` (`unexpected_silent_ranges`, `lra_lu`) and `yacut audio at draft.json --resource-root . --at <t1,t2,...> --window-ms 100 --json` (`clipping_risk`, `silent_gap`, `track_rms_db`).
- Enforce `aesthetic-guardrails.md` Section 6 Veto Checklist; patch failing L1 `params` and re-check only the affected timestamp.

### Step 7 — YACut Review Deck Delivery *(Default Stopping Point — Do NOT Auto-Export)*

Once Step 5 & Step 6 pass—or whenever the user asks to `open preview` / `open review deck` / `open plugin` (「打开预览 / 打开审片台 / 打开插件」, even with no draft yet)—**start/refresh YACut Review Deck (passing a ~10-char `note` summarizing the edit for snapshot history), echo the full `preview_url` (with port and `?token=...`) verbatim in your reply, and STOP**—never run `yacut export` unless explicitly asked.
- **Load only in Step 7**: **[references/review-deck.md](references/review-deck.md)** for host delivery (`open_preview` MCP vs. `yacut preview open [<draft.json>] [--note "<~10-char>"] --static-html <SKILL_DIR>/assets/preview.html`, empty-launch support, `state.loaded` check), review-note feedback (`x = normX - 0.5, y = normY - 0.5`), and snapshot history (`yacut history` / `undo` / `redo`).

### Step 8 — Explicit-Only Final Export (`yacut export`)

Run **only** when the user explicitly confirms export after previewing or explicitly requested a rendered file:

```bash
yacut export draft.json -o out/final.mp4 --resource-root . --workflow sdr_rec709 --preset youtube_1080p_sdr --json
```

- **Choosing `--workflow` / `--preset`**: Load **[references/presets.md](references/presets.md)** (and `yacut presets --json`) for SDR/HDR, ProRes/alpha, audio-only, LUFS loudness, and FPS inheritance rules.
- Optional overrides: `--width`/`--height`, `--fps <N|N/D>`, `--bitrate`, `--in`/`--out`, `--no-video`/`--no-audio`, `--cpu`, `--subtitles <burn|soft|none>`, `--subtitle-codec <auto|mov_text|srt|ass|vtt>`, `--subtitle-sidecar <none|srt|vtt|ass>`, `--subtitle-tracks <ids>`.
- Run `yacut probe out/final.mp4 --json` afterward to verify resolution, FPS, duration, codec, and audio streams.

---

## CLI Exit Codes & Critical Guardrails

**Exit Codes**: `0` OK (`data` or final `export` JSONL `event == "result"`) · `1` runtime/IO/codec error (try `--cpu`) · `2` invalid CLI args/preset · `3` validation/preflight error (fix `issues[]`) · `4` cancelled.

1. **Relative POSIX Paths Only**: All `assets` and `idt.lut` paths must be relative POSIX from `--resource-root` (no `/`, `\`, `C:`, or `content://`); plaintext effect dirs must stay inside `--resource-root` and contain `package.json`.
2. **Respect L1/L2 Boundaries & Time Coordinates**: Never put `canvas.fps` (use `--workflow` / `export --fps`), `source.out`, L1 params on L2 clips, or filters inside L1 `spans[]`. Keyframes use clip-local ms on clips/filters and `[0.0, 1.0]` on transitions (see `draft-v1-cheat-sheet.md`).
3. **Never Overwrite Source Media & Never Auto-Export**: Always write outputs to dedicated paths and stop at Review Deck unless export was explicitly requested.
