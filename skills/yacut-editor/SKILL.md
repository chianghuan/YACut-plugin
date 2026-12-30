---
name: yacut-editor
description: >-
  Edit, analyze, transcribe, plan, validate, visually inspect, preview, and
  export multi-track video, audio, rich-text titles, word-level subtitles,
  color-managed HDR/Log footage, Track Mattes / adjustment layers, Lua 5.4
  vector graphics, and plaintext/packed .yafx GPU effects/transitions using
  the local YACut CLI (`yacut`), with built-in editorial craft guardrails,
  storyline/pacing choreography, and industry editing templates. Use whenever
  the user asks to cut, trim, merge, speed-change, subtitle, grade, add
  transitions, motion graphics, mattes, or text animations to videos/audio,
  plan an Edit Script, or inspect/fix a YACut Draft v1 JSON.
license: MIT
compatibility: >-
  Requires the local `yacut` CLI binary on PATH (installed separately from
  https://github.com/chianghuan/YACut-cli). Works offline on macOS, Linux, and
  Windows with terminal execution access.
metadata:
  author: Jiang Huan
  version: "1.2.0"
  repository: https://github.com/chianghuan/YACut-plugin
  engine_repository: https://github.com/chianghuan/YACut-cli
---

# YACut Video Editor Skill

Drive the local `yacut` CLI to perform deterministic, color-managed, multi-track video and audio editing via **YACut Draft v1 JSON** paired with bundled editorial craft & genre templates (`references/craft/`).

> **Core Principle**: Route by project scale (**Fast-Path** vs. **Full Director SOP** via `references/craft/`), triage media **Text/ASR-first** (`probe` + `audio analyze` + external subtitles or LLM-native word-level `.asr.json` before targeted `contact-sheet` sampling), validate offline, verify `1–3` representative composition frames against aesthetic veto gates, and **stop at YACut Review Deck for user review—never run `yacut export` automatically unless the user explicitly asks to export**.

---

## Standard Editing Workflow

### Step 1 — Environment Check & Fast/Full Track Routing

Verify `yacut` availability, host capabilities (GPU renderer, hardware codecs, bundled OFL fonts), and presets:

```bash
yacut doctor --json
yacut presets --json
```

- **If `yacut` is missing on `PATH`**: Stop and ask the user to install `yacut` from [YACut.CLI](https://github.com/chianghuan/YACut-cli). **Never** execute remote `curl | sh` installers without explicit user consent.
- **Route Workflow Depth (By Clip Count + Cumulative Raw Duration + Intent)**:
  - **Long-Form & Multi-Clip Scale Gate**: Whenever **any single clip `> 5 min` (`300,000 ms`)**, **cumulative speech-bearing footage `> 10 min` (`600,000 ms`)**, **OR the planned timeline exceeds `25` clips**, also load **[references/long-form-scale.md](references/long-form-scale.md)** before transcribing audio or assembling `draft.json` (`<= 5 min` chunked ASR, subagent context isolation, and deterministic `work/build_draft.py` + timeline-remapped `.asr.json`).
  - **Fast-Path (轻量快通道)**: **`<= 3` source clips AND `<= 3 min` (`180 s`) total raw footage AND explicit user instructions** (e.g., trim head/tail, prune dead air + subtitle one talking-head clip, speed-compress a short screencast, add a title). Load **[references/craft/aesthetic-guardrails.md](references/craft/aesthetic-guardrails.md)**, write a **5–8 line Mini Edit Plan**, and proceed directly to `draft.json`.
  - **Full Director SOP (导演全流程)**: **`> 3` source clips OR `> 3 min` cumulative raw footage OR open-ended creative editing** (montage, vlog, multi-clip narrative, promo, interview, ceremony, or custom genre). Load **[references/craft/aesthetic-guardrails.md](references/craft/aesthetic-guardrails.md)** + **[references/craft/pacing-and-storyboard.md](references/craft/pacing-and-storyboard.md)**, plus **at most 1 matching Industry Template** below (**optional**—never force-fit!):

| Content Type | 中文场景 | Template Reference | Primary Editorial Driver |
| :--- | :--- | :--- | :--- |
| **Talking-Head / Knowledge / Commentary** | 口播快剪 | [references/craft/templates/talking-head.md](references/craft/templates/talking-head.md) | Spoken clarity, dead-air/stumble pruning, B-roll/punch-in coverage, clean subtitles |
| **9:16 Vertical Montage / Short-Form Reel** | 9:16 竖屏混剪 | [references/craft/templates/vertical-reel.md](references/craft/templates/vertical-reel.md) | 2-second hook, musical energy cuts, 3-Zone Framing for wide clips, `9:16` safe zones |
| **Narrative / Travel / Lifestyle Vlog** | Vlog 叙事 | [references/craft/templates/vlog.md](references/craft/templates/vlog.md) | Proactive story proposal, chapter curation, live room tone, J/L cuts, Turn Quiet Drop |
| **Brand Film / Product Launch / Promo** | 品牌/产品宣传片 | [references/craft/templates/brand-promo.md](references/craft/templates/brand-promo.md) | Problem-to-solution arc, hero product framing, disciplined brand palette, steady CTA |
| **Tutorial / Screencast / Walkthrough** | 教程与录屏讲解 | [references/craft/templates/tutorial-screencast.md](references/craft/templates/tutorial-screencast.md) | Outcome-first hook, `>= 1080p` UI legibility, wait/typing speed compression, clear cursor/terminal |
| **Commentary / Recap & Highlight Mix** | 解说混剪 | [references/craft/templates/commentary-recap.md](references/craft/templates/commentary-recap.md) | Tight punctuated narration interleaved with un-narrated original-audio emotional peaks & 3-layer ducking |

  - **No Matching Template or User Declines Templates** *(follow [references/craft/pacing-and-storyboard.md](references/craft/pacing-and-storyboard.md) §1.5 — skip `templates/*.md`)*:
    - **Priority Law**: **`User Explicit Intent > Director Funnel > Industry Templates`**, while **Physical & Aesthetic Guardrails (`scale <= 1.8x`, clean color, speech breath margins + `15–30 ms` fades, zero fabrication, Step 6 Veto Gates, Step 7 Review Deck stop) ALWAYS apply**.
    - **Template-Free / Chronological Clean Assembly / User Script**: When the user asks for no-frills chronological assembly (*"别套模板 / 按顺序去废片顺剪"*) or provides a custom script, keep capture/script order, prune only misfires/dead air/NG retakes, and do **not** impose 3-act shuffling, artificial `1.5 s` hooks, unrequested titles, or unrequested BGM.
    - **Unmatched / Hybrid / Reference-Driven Genres**: Never shoehorn interviews, ceremonies, live music/dance, sports/gaming, or documentaries into an ill-fitting template—derive pacing from first principles (primary driver, pause semantics, intact action/performance protection, diegetic-first sound), scope secondary rules to bounded chapters in hybrid edits, or extract measured ASL & mix directly from a user-supplied reference video.

### Step 2 — Text/ASR-First Multimodal Media Funnel

Screen all assets with cheap text/audio signals **first** so 10–50 clip projects never flood context with raw contact sheets:

1. **L0 Batch Technical & Audio Scan (`probe` + `audio analyze` across all clips)**:
   ```bash
   yacut probe media/clip.mp4 --json
   yacut audio analyze media/clip.mp4 --silence-db -40 --min-silence-ms 300 --json
   yacut audio analyze media/bgm.m4a --beats --json   # music/rhythm-driven edits
   ```
   - Inspect display dimensions, `rotation_cw`, rational FPS, duration, color transfer/primaries (SDR vs. Log/HDR), `integrated_lufs`, and silence/speech windows. Immediately drop `< 1.5 s` pocket misfires.
   - For beat-synced / music-driven edits, pass `--beats --json` on the BGM track to obtain `estimated_bpm`, `bpm_confidence`, `beat_timestamps_ms`, and `energy_drops_ms` so cuts and climax transitions lock to real musical beats/drops instead of guessed intervals.

2. **L1 Word-Level Speech & Subtitle Acquisition (External First → Multimodal LLM Audio)**:
   Whenever speech content drives cutting or subtitling (**do NOT look for local third-party `whisper` CLIs**):
   - **Priority 1 — External / Embedded Subtitles First**: Check for existing `.srt`, `.vtt`, `.ass`, or `.asr.json` files alongside the footage (or subtitle streams reported by `probe`) and read them directly.
   - **Priority 2 — Extract Audio & Transcribe With the Multimodal LLM Itself**: Extract lightweight `16 kHz` mono WAV:
     ```bash
     yacut extract-audio media/clip.mp4 -o work/clip_16k.wav --preset audio_asr_16k_wav --json
     ```
     Read `work/clip_16k.wav` **directly using your own multimodal audio perception** and save a **YACut-native word-level ASR JSON subtitle file** (`work/clip.asr.json`, referenced in `assets{}` with `"kind": "subtitle"` or inlined as `clip.words[]`):
     ```json
     {
       "language": "zh-Hans",
       "segments": [
         {
           "id": "0",
           "start_ms": 420,
           "end_ms": 2380,
           "text": "这期聊聊剪辑节奏",
           "words": [
             { "word": "这期", "start_ms": 420, "end_ms": 760 },
             { "word": "聊聊", "start_ms": 760, "end_ms": 1180 },
             { "word": "剪辑", "start_ms": 1180, "end_ms": 1720 },
             { "word": "节奏", "start_ms": 1720, "end_ms": 2380 }
           ]
         }
       ]
     }
     ```
     *(If the current host model does not support audio input, cut pauses from `audio analyze` silence intervals and ask the user for transcript text—never guess dialogue from video frames.)*
   - Prune start/stop recording cues, off-theme takes, and duplicate retakes *in text* before sampling images.

3. **L2 Targeted Visual Sampling (`inspect-video` on Shortlisted Clips Only)**:
   - Sample **only shortlisted candidate clips** (`3x2`/`3x3` JPEG sheet for `<= 60 s`, `4x3` for `> 60 s`; optional `1–2` targeted `--at <ms>` frames for fine framing) and visually read the generated images:
     ```bash
     yacut inspect-video media/clip.mp4 -o work/sheet_clip.jpg --contact-sheet 3x3 --format jpg --json
     ```

### Step 3 — Edit Plan & Engineering Budget Check

Follow the loaded `references/craft/` guides to produce either a **5–8 line Mini Edit Plan** (Fast-Path) or a **Standard Edit Script** (Full Director SOP), verifying these YACut engineering rules before writing JSON:
- **Source media budget**: `source.in + (timeline.end - timeline.start) * speed <= asset_duration_ms` (plus unused handle on both sides for `layout: "handle"` `.yafx` transitions).
- **Unified breath margins**: `40–80 ms` when cutting directly against `audio analyze` waveform/silence edges; `80–120 ms` pre-onset / `150–220 ms` post-offset when cutting from word-level ASR timestamps, plus `15–30 ms` `fade_in`/`fade_out`.
- **Dialogue leveling & 2-state section BGM**: Level spoken clips toward a shared LUFS baseline via linear `volume = 10 ^ ((target_lufs - measured_lufs) / 20)`; shape BGM with a clean 2-state section envelope (`0.05–0.10` under speech sections with `< 0.8 s` pause hysteresis; `0.40–0.70` on pure visual sections).

### Step 4 — Declarative Draft v1 Authoring

Translate the plan 1-to-1 into `draft.json`:
- Consult [references/draft-v1-cheat-sheet.md](references/draft-v1-cheat-sheet.md) for exact field names (`graphic` clips, `tracks[].matte` / `guide` / `adjustment` layers, `sizing_mode`, `vector_style`, `json` args), coordinate systems, and L1/L2/L3 hot-reload boundaries.
- Consult [references/presets-and-effects.md](references/presets-and-effects.md) for workflow/export presets, preflight rules, and official `.yafx` parameters (omitted/missing `transition.asset` falls back cleanly to a hard cut).
- Consult [references/lua-vector-and-shaders.md](references/lua-vector-and-shaders.md) whenever authoring custom bare-dir plaintext GLSL (Full 450 or Body-Only `effect_main`), Lua 5.4 vector `CanvasPass` / procedural brushes, multi-outlet `outputs[]`/`exports{}`, or running `yacut effect check` / `yacut effect pack`.
- Consult [references/recipes.md](references/recipes.md) to lazy-load **only the 1 matching recipe** under `references/recipes/*.md` (and use [references/long-form-scale.md](references/long-form-scale.md) `work/build_draft.py` whenever assembling `> 25` clips). When iterating on framing, volume, styling, or keyframes, patch **only L1 `params`**.

### Step 5 — Offline Validation & Auto-Repair

Always validate with the target `--resource-root`, `--workflow`, and `--preset`:

```bash
yacut validate draft.json --resource-root . --workflow sdr_rec709 --preset youtube_1080p_sdr --json
```

- Fix every `error` diagnostic (and actionable `warning`s) in `data.issues` via its RFC 6901 JSON Pointer `path` until `ok: true` (exit code `0`).

### Step 6 — Representative Composition & Audio Self-Check

YACut's deterministic render graph guarantees frame-accurate cut and transition continuity—do **not** poll before/mid/after transition boundary frames. Prefer **targeted contact sheets** (`--contact-sheet <C>x<R>` combined with `--at <t1,t2,...>` or `--range <start:end:step>`) to pack `1–4` key timestamps into one image and save VLM tokens, and use targeted visual/audio diagnostics only when needed:

```bash
# Targeted multi-timestamp contact sheet (overview or key moments in 1 image)
yacut inspect-video draft.json --resource-root . -o work/preview_sheet.jpg --contact-sheet 3x3 --format jpg --json
yacut inspect-video draft.json --resource-root . --at 500,1500,3000 -o work/key_moments.png --contact-sheet 3x1 --format png --json

# On-demand visual diagnostics (use only when diagnosing a specific issue)
yacut inspect-video draft.json --resource-root . --at 1500 --show-bounds -o work/bounds_1500.png --json       # OBB overlay + exact normalized coords
yacut inspect-video draft.json --resource-root . --at 1500 --crop 0.1,0.7,0.8,0.25 -o work/crop_sub.png --json # zoom into small text/UI
yacut inspect-video draft.json --resource-root . --onion 500:1200:5 -o work/motion_trail.png --json            # motion/easing trajectory (2..32 frames)

# Draft-level audio mix verification (LUFS/LRA, unexpected silent gaps, waveform PNG, per-track balance)
yacut audio analyze draft.json --resource-root . --waveform work/mix_waveform.png --json
yacut audio at draft.json --resource-root . --at 1500,3000 --window-ms 100 --json
```

Verify against [references/craft/aesthetic-guardrails.md](references/craft/aesthetic-guardrails.md) (Section 6 Veto Checklist: `scale <= 1.8x` subject clarity, `>= 4.5:1` text contrast, zero face/UI/safe-zone collision, proper Log/HDR color, plus `audio analyze` `unexpected_silent_ranges` / `lra_lu` and `audio at` `clipping_risk` / `silent_gap` / dialogue-vs-BGM `track_rms_db`). Fix any failing L1 `params` and re-check only the affected timestamp.

### Step 7 — YACut Review Deck Delivery *(Default Stopping Point — Do NOT Auto-Export)*

Once `draft.json` passes `validate` and Step 6, **open or refresh YACut Review Deck and STOP there** to hand the live preview to the user (never jump automatically into `yacut export` unless the user explicitly asked for an exported output file):

1. **Antigravity (`aux_pane` MCP App — when `open_preview` MCP tool is available)**:
   - Call `open_preview(draft_path, resource_root)` to focus and hot-reload the right-side **YACut Review Deck** pane.
2. **Pure CLI Clients (WorkBuddy, Doubao Office, Claude Code, Cursor, Codex, Gemini CLI, OpenClaw, Trae, Windsurf, Copilot, Cline, Roo Code)**:
   - Pass `--static-html <SKILL_DIR>/assets/preview.html` (where `<SKILL_DIR>` is the directory containing this `SKILL.md`) so the Review Deck Web UI resolves reliably regardless of install path (`open` also accepts a standalone media file `<draft.json|media>` and `--cpu` for software-renderer fallback):
     ```bash
     yacut preview open <draft.json> --resource-root <dir> --static-html <SKILL_DIR>/assets/preview.html --json
     ```
   - **Verify load state**: Top-level `"ok": true` only confirms the daemon responded—always verify `state.loaded == true` and absence of `state.error` in the JSON output (`yacut preview status --json` checks daemon state; `yacut preview stop --json` shuts it down).
   - **Surface `preview_url` by host**:
     - **WorkBuddy**: call `present_files([preview_url])` (do **not** pass `--open-browser`).
     - **Doubao Office**: open `preview_url` in the preview panel or present as a clickable link.
     - **Terminal-only agents**: add `--open-browser` on initial open, omitting `--open-browser` on subsequent hot-reloads (`reused: true`).
3. **Annotation Feedback Loop & Coordinate Mapping**:
   - When the user clicks **「马上修改」** or asks to apply review notes, fetch notes via `get_review_notes` (MCP) or `yacut preview notes --json` (CLI).
   - **CLI `notes[]` schema & coordinate conversion**: Each note contains `timecode` (`"HH:MM:SS.mmm"`), `shape` (`"pin"` | `"rect"` | `"lasso"` | `"timeline"`), `text`, and either:
     - **Canvas annotations (`"pin"` / `"rect"` / `"lasso"`)**: **top-left-origin `[0.0, 1.0]` normalized canvas coordinates** (`normX`/`normY` for `"pin"`, `rect.{x1, y1, x2, y2}` bounding box for `"rect"`/`"lasso"`, plus `contour[{x, y}]` for `"lasso"`). When translating a note's target position to `draft.json` L1 `params.clips.<id>.{x, y}` (**center-origin** offset where `(0.0, 0.0)` is canvas center), convert via **`x = normX - 0.5`** and **`y = normY - 0.5`** (for `subtitle_position`, convert to edge `margin_x` / `margin_y`).
     - **Timeline object annotations (`"timeline"`)**: `target.{kind, trackId, clipId?, effectId?, transitionId?, label, startMs?, endMs?}` identifying the exact clip, effect chip, or transition (`kind: "clip" | "effect" | "transition"`) the user clicked on the multi-track timeline.
   - Patch `draft.json` (preferring L1 `params`) → `yacut validate` → reload Review Deck (`open_preview` or `yacut preview open`) → clear resolved notes via `clear_review_notes` or `yacut preview clear-notes --json`.

### Step 8 — Explicit-Only Final Export (`yacut export`)

Run `yacut export` **only when the user explicitly confirms export after previewing, or explicitly requested a rendered output file in their prompt**:

```bash
yacut export draft.json -o out/final.mp4 --resource-root . --workflow sdr_rec709 --preset youtube_1080p_sdr --json
```

- Use `--in <ms>` / `--out <ms>` for partial test renders, and run `yacut probe out/final.mp4 --json` afterward to confirm output resolution, FPS, duration, codec, and audio streams.

---

## CLI Exit Codes & JSON Contract

| Exit Code | Meaning | Action |
| :---: | :--- | :--- |
| `0` | Success | Parse `data` (or final JSONL `event == "result"` for `export`) |
| `1` | Runtime / I/O / codec error | Inspect `error.code` and `error.message`; check `doctor` or retry with `--cpu` |
| `2` | Invalid CLI arguments or unknown preset | Fix flags; re-check `yacut presets --json` |
| `3` | Draft validation or preset preflight failure | Fix every `error` in `issues[]` using JSON Pointer `path` |
| `4` | Cancelled | Safe to retry or resume |

---

## Critical Guardrails & Common Pitfalls

1. **Relative POSIX Paths Only**: All `assets` and `idt.lut` paths must be relative POSIX paths from `--resource-root` (e.g. `"media/a.mp4"`, `"effects/callout"`). **Never** use leading `/`, `\`, drive letters (`C:`), or `content://` URIs. Unpacked bare effect directories must reside inside `--resource-root` (no `..`/symlink escape) and contain `manifest.json` or `package.json`.
2. **Three Distinct Time Coordinate Systems** (monotonically non-decreasing `t`):
   - `tracks[].clips[].timeline.{start, end}`: **timeline integer ms** (`[start, end)`, `0 <= start < end`).
   - `params.clips.*` (including `vector_style` and `graphic` `args`), `params.tracks.*`, and **all** clip filter `params.effects.<clip_effect_id>.args.*` (including partial-span `[start, end)` text `.yafx` filters): **clip-local ms** (`0` = clip start).
   - Transition `params.effects.<transition_id>.args.*` keyframes **only**: **normalized progress `[0.0, 1.0]`**.
3. **Omit `source.out`**: Specify only `"source": { "in": <ms> }`.
4. **L2 `clip.effects[]` vs L1 `text_style.spans[]`**: Styled text overrides belong in L1 `spans[]`; partial-span `.yafx` GPU filters belong in **L2 `clip.effects[]`** with 0-based UTF-32 `[start, end)` indices.
5. **External `.yafx` Transitions & Handle Margin**: `from_clip` and `to_clip` must satisfy `from.end == to.start` on the same video track. Declare external `.yafx` packages in `assets{}` (omitted/missing `asset` falls back to a hard cut) and ensure sufficient source handle in `layout: "handle"`.
6. **Color & License Preflight**: Match HDR export presets with `hdr_bt2020` / `aces_2_0_cinema` workflows; on `allow_gpl_codecs: false` builds without hardware encoders, prefer `web_modern_av1` or `proxy_prores`.
7. **Anchor-Centered Scaling & PiP Placement**: `scale` pivots around `(anchor_x, anchor_y)` (default `(0.5, 0.5)` center) on `video`, `image`, and `text` clips alike—`scale: 1.12` with `x: 0, y: 0` zooms straight into center; for corner PiP (`s < 1`), offset `x = ±(0.5 - s * 0.5 - margin)` or set `anchor_x: 0, anchor_y: 0`.
8. **Bundled SIL OFL Default Fonts & Multi-Language System Fallback**: Built-in `Inter-Variable.ttf` (Latin/Cyrillic/Greek) + `NotoSansSC-Regular.otf` (Chinese/Kana) render ahead of OS system font fallback (`CoreText` / `DirectWrite` / `Fontconfig`) without requiring `kind: "font"`. Bind an explicit `kind: "font"` asset for custom brand typography or `--strict-portable` archives.
9. **Strict L1/L2 Field Placement, Timeline FPS, Linear `volume` & LUFS Presets**: Draft v1 `canvas` has **no** `canvas.fps` field (`UNKNOWN_FIELD` if present) — timeline FPS comes from `--workflow` (default `30 fps`, or `23.976 fps` for `aces_2_0_cinema`), and export presets without a locked FPS (e.g. `youtube_1080p_sdr`, `master_prores_422_hq`) inherit that **timeline FPS** (not individual clip source FPS); override explicitly via `yacut export --fps <N>` (e.g. `--fps 24` or `--fps 60`) when matching source or target frame rate. Keep `volume`/`mute`/`fade_*`/`scale`/`opacity` in L1 `params.clips.<id>` (`UNKNOWN_FIELD` if placed on L2 clips). `volume` is linear amplitude (`1.0 = 0 dB`, `0.50 ≈ -6 dB`, `0.25 ≈ -12 dB`, `0.10 = -20 dB`, `0.05 ≈ -26 dB`), and `-14 LUFS` requires a platform preset like `youtube_1080p_sdr` or `tiktok_1080p_vertical` (`web_compat_h264` has `Target LUFS: none`).
10. **Never Overwrite Source Media & Never Auto-Export Unprompted**: Write working/output files to dedicated paths, and stop at Review Deck preview unless export was explicitly requested.

---

## Reference Documentation

- **[references/craft/aesthetic-guardrails.md](references/craft/aesthetic-guardrails.md)** — Aspect-ratio integrity (`scale <= 1.8x`, 3-Zone / diptych framing), anti-AI-slop restraint, typography/safe zones, honest conflict pushback, and composition veto gates.
- **[references/craft/pacing-and-storyboard.md](references/craft/pacing-and-storyboard.md)** — Fast/Full track routing, 6-step Pre-Edit Director Funnel, speech breath margins, LUFS leveling, 2-state section BGM mixing, and Standard Edit Script format.
- **`references/craft/templates/*.md`** — 5 industry editing templates (`talking-head`, `vertical-reel`, `vlog`, `brand-promo`, `tutorial-screencast`).
- **[references/draft-v1-cheat-sheet.md](references/draft-v1-cheat-sheet.md)** — Draft v1 schema (`graphic`, `matte`/`guide`/`adjustment`, `sizing_mode`, `vector_style`, `json` args), L3/L2/L1 rules, animation syntax, and `validate` error-code table.
- **[references/presets-and-effects.md](references/presets-and-effects.md)** — Workflow/export presets, preflight rules, official `.yafx` parameters, and zero-external-tool `yacut effect check` / `pack` summary.
- **[references/lua-vector-and-shaders.md](references/lua-vector-and-shaders.md)** — Bare-dir plaintext GLSL (Full 450 & Body-Only `effect_main`), Lua 5.4 4-module vector DSL (`svg.*`/`canvas.*`/`anim.*`/`text.*`), SkSL/Perlin/HDR procedural brushes, `CanvasPass` + `CustomShaderPass` pipelines, and multi-outlet `outputs[]`/`exports{}`.
- **[references/long-form-scale.md](references/long-form-scale.md)** — Chunked `<= 5 min` ASR, subagent context isolation (`> 10 min` speech), and deterministic Python `draft.json` + `.asr.json` builder (`> 25` clips).
- **[references/recipes.md](references/recipes.md)** — Lazy-load index for modular Edit Scripts + validated Draft v1 JSON recipes (`references/recipes/*.md`, including Lua vector graphics and Track Matte cutouts).
