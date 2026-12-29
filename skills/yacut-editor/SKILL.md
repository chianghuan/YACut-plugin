---
name: yacut-editor
description: >-
  Edit, analyze, transcribe, plan, validate, visually inspect, preview, and
  export multi-track video, audio, rich-text titles, word-level subtitles,
  color-managed HDR/Log footage, and .yafx GPU effects/transitions using the
  local YACut CLI (`yacut`). Use whenever the user asks to cut, trim, merge,
  speed-change, subtitle, grade, add transitions or text animations to
  videos/audio, or inspect/fix a YACut Draft v1 JSON.
license: MIT
compatibility: >-
  Requires the local `yacut` CLI binary on PATH (installed separately from
  https://github.com/chianghuan/YACut-cli). Works offline on macOS, Linux, and
  Windows with terminal execution access.
metadata:
  author: Jiang Huan
  version: "1.1.0"
  repository: https://github.com/chianghuan/YACut-plugin
  engine_repository: https://github.com/chianghuan/YACut-cli
---

# YACut Video Editor Skill

Drive the local `yacut` CLI to perform deterministic, color-managed, multi-track video and audio editing via **YACut Draft v1 JSON**.

> **Core Principle**: Route by project scale (**Fast-Path** vs. **Full Director SOP** via `yacut-craft`), triage media **Text/ASR-first** (`probe` + `audio analyze` + external subtitles or LLM-native word-level `.asr.json` before targeted `contact-sheet` sampling), validate offline, verify `1–3` representative composition frames, and **stop at YACut Review Deck for user review—never run `yacut export` automatically unless the user explicitly asks to export**.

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
  - **Fast-Path (轻量快通道)**: **`<= 3` source clips AND `<= 3 min` (`180 s`) total raw footage AND explicit user instructions** (e.g., trim head/tail, prune dead air + subtitle one talking-head clip, speed-compress a short screencast, add a title). Write a **5–8 line Mini Edit Plan** and proceed directly to `draft.json`.
  - **Full Director SOP (导演全流程)**: **`> 3` source clips OR `> 3 min` cumulative raw footage OR open-ended creative editing** (montage, vlog, multi-clip narrative, promo). Load **`yacut-craft`** (`SKILL.md` + `pacing-and-storyboard.md` + 1 matching template; fall back to [references/editorial-craft.md](references/editorial-craft.md) only if `yacut-craft` is absent) and follow its 6-step Director Funnel + Edit Script.

### Step 2 — Text/ASR-First Multimodal Media Funnel

Screen all assets with cheap text/audio signals **first** so 10–50 clip projects never flood context with raw contact sheets:

1. **L0 Batch Technical & Audio Scan (`probe` + `audio analyze` across all clips)**:
   ```bash
   yacut probe media/clip.mp4 --json
   yacut audio analyze media/clip.mp4 --silence-db -40 --min-silence-ms 300 --json
   ```
   - Inspect display dimensions, `rotation_cw`, rational FPS, duration, color transfer/primaries (SDR vs. Log/HDR), `integrated_lufs`, and silence/speech windows. Immediately drop `< 1.5 s` pocket misfires.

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

Follow **`yacut-craft`** (or [references/editorial-craft.md](references/editorial-craft.md) quick card) to produce either a **5–8 line Mini Edit Plan** (Fast-Path) or a **Standard Edit Script** (Full Director SOP), verifying these YACut engineering rules before writing JSON:
- **Source media budget**: `source.in + (timeline.end - timeline.start) * speed <= asset_duration_ms` (plus unused handle on both sides for `layout: "handle"` `.yafx` transitions).
- **Unified breath margins**: `40–80 ms` when cutting directly against `audio analyze` waveform/silence edges; `80–120 ms` pre-onset / `150–220 ms` post-offset when cutting from word-level ASR timestamps, plus `15–30 ms` `fade_in`/`fade_out`.
- **Dialogue leveling & 2-state section BGM**: Level spoken clips toward a shared LUFS baseline via linear `volume = 10 ^ ((target_lufs - measured_lufs) / 20)`; shape BGM with a clean 2-state section envelope (`0.05–0.10` under speech sections with `< 0.8 s` pause hysteresis; `0.40–0.70` on pure visual sections).

### Step 4 — Declarative Draft v1 Authoring

Translate the plan 1-to-1 into `draft.json`:
- Consult [references/draft-v1-cheat-sheet.md](references/draft-v1-cheat-sheet.md) for exact field names, coordinate systems, and L1/L2/L3 hot-reload boundaries.
- Consult [references/presets-and-effects.md](references/presets-and-effects.md) for workflow/export presets and external `.yafx` effect/transition parameters (omitted/missing `transition.asset` falls back cleanly to a hard cut).
- Consult [references/recipes.md](references/recipes.md) for tested patterns. When iterating on framing, volume, styling, or keyframes, patch **only L1 `params`**.

### Step 5 — Offline Validation & Auto-Repair

Always validate with the target `--resource-root`, `--workflow`, and `--preset`:

```bash
yacut validate draft.json --resource-root . --workflow sdr_rec709 --preset youtube_1080p_sdr --json
```

- Fix every `error` diagnostic (and actionable `warning`s) in `data.issues` via its RFC 6901 JSON Pointer `path` until `ok: true` (exit code `0`).

### Step 6 — Representative Composition Self-Check

YACut's deterministic render graph guarantees frame-accurate cut and transition continuity—do **not** poll before/mid/after transition boundary frames. Render **at most 1 overview contact sheet** (`3x3`, JPEG) plus **`1–3` representative content frames** (`--at <ms>`, PNG — e.g., hook title, mixed-aspect/zoomed shot, densest 2-line caption):

```bash
yacut inspect-video draft.json --resource-root . -o work/preview_sheet.jpg --contact-sheet 3x3 --format jpg --json
yacut inspect-video draft.json --resource-root . --at 1500 -o work/check_1500ms.png --format png --json
```

Verify against [references/editorial-craft.md](references/editorial-craft.md) (`scale <= 1.8x` subject clarity, `>= 4.5:1` text contrast, zero face/UI/safe-zone collision, proper Log/HDR color). Fix any failing L1 `params` and re-check only the affected timestamp.

### Step 7 — YACut Review Deck Delivery *(Default Stopping Point — Do NOT Auto-Export)*

Once `draft.json` passes `validate` and Step 6, **open or refresh YACut Review Deck and STOP there** to hand the live preview to the user (never jump automatically into `yacut export` unless the user explicitly asked for an exported output file):

1. **Antigravity (`aux_pane` MCP App — when `open_preview` MCP tool is available)**:
   - Call `open_preview(draft_path, resource_root)` to focus and hot-reload the right-side **YACut Review Deck** pane.
2. **WorkBuddy, Doubao Office (豆包办公), Claude Code, Cursor & Codex (Pure CLI)**:
   ```bash
   yacut preview open <draft.json> --resource-root <dir> --json
   ```
   - **WorkBuddy**: call `present_files([preview_url])` (do **not** pass `--open-browser`).
   - **Doubao Office**: open `preview_url` in the preview panel or present as a clickable link.
   - **Terminal-only agents**: pass `--open-browser` on first open (`yacut preview open <draft.json> --resource-root <dir> --open-browser --json`), omitting `--open-browser` on subsequent hot-reloads.
3. **Annotation Feedback Loop**:
   - When the user clicks **「马上修改」** or asks to apply review notes: fetch notes via `get_review_notes` (MCP) or `yacut preview notes --json` (CLI) → patch `draft.json` (preferring L1 `params`) → `yacut validate` → reload Review Deck → clear resolved notes via `clear_review_notes` or `yacut preview clear-notes --json`.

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

1. **Relative POSIX Paths Only**: All `assets` and `idt.lut` paths must be relative POSIX paths from `--resource-root` (e.g. `"media/a.mp4"`). **Never** use leading `/`, `\`, drive letters (`C:`), or `content://` URIs.
2. **Three Distinct Time Coordinate Systems** (monotonically non-decreasing `t`):
   - `tracks[].clips[].timeline.{start, end}`: **timeline integer ms** (`[start, end)`, `0 <= start < end`).
   - `params.clips.*` & `params.tracks.*` & clip `effects` keyframes: **clip-local ms** (`0` = clip start).
   - Transition `params.effects.<transition_id>.args.*` keyframes: **normalized progress `[0.0, 1.0]`**.
3. **Omit `source.out`**: Specify only `"source": { "in": <ms> }`.
4. **L2 `clip.effects[]` vs L1 `text_style.spans[]`**: Styled text overrides belong in L1 `spans[]`; partial-span `.yafx` GPU filters belong in **L2 `clip.effects[]`** with 0-based UTF-32 `[start, end)` indices.
5. **External `.yafx` Transitions & Handle Margin**: `from_clip` and `to_clip` must satisfy `from.end == to.start` on the same video track. Declare external `.yafx` packages in `assets{}` (omitted/missing `asset` falls back to a hard cut) and ensure sufficient source handle in `layout: "handle"`.
6. **Color & License Preflight**: Match HDR export presets with `hdr_bt2020` / `aces_2_0_cinema` workflows; on `allow_gpl_codecs: false` builds without hardware encoders, prefer `web_modern_av1` or `proxy_prores`.
7. **Anchor-Centered Scaling & PiP Placement**: `scale` pivots around `(anchor_x, anchor_y)` (default `(0.5, 0.5)` center) on `video`, `image`, and `text` clips alike—`scale: 1.12` with `x: 0, y: 0` zooms straight into center; for corner PiP (`s < 1`), offset `x = ±(0.5 - s * 0.5 - margin)` or set `anchor_x: 0, anchor_y: 0`.
8. **Bundled SIL OFL Default Fonts & Multi-Language System Fallback**: Built-in `Inter-Variable.ttf` (Latin/Cyrillic/Greek) + `NotoSansSC-Regular.otf` (Chinese/Kana) render ahead of OS system font fallback (`CoreText` / `DirectWrite` / `Fontconfig`) without requiring `kind: "font"`. Bind an explicit `kind: "font"` asset for custom brand typography or `--strict-portable` archives.
9. **Strict L1/L2 Field Placement, Linear `volume` & LUFS Presets**: Pass FPS via `yacut export --fps <N>` (never `canvas.fps`), and keep `volume`/`mute`/`fade_*`/`scale`/`opacity` in L1 `params.clips.<id>` (`UNKNOWN_FIELD` if placed on L2 clips). `volume` is linear amplitude (`1.0 = 0 dB`, `0.50 ≈ -6 dB`, `0.25 ≈ -12 dB`, `0.10 = -20 dB`, `0.05 ≈ -26 dB`), and `-14 LUFS` requires a platform preset like `youtube_1080p_sdr` or `tiktok_1080p_vertical` (`web_compat_h264` has `Target LUFS: none`).
10. **Never Overwrite Source Media & Never Auto-Export Unprompted**: Write working/output files to dedicated paths, and stop at Review Deck preview unless export was explicitly requested.

---

## Reference Documentation

- **`yacut-craft` Skill** *(load alongside `yacut-editor` when installed; [YACut-craft](https://github.com/chianghuan/YACut-craft))* — Canonical Fast/Full Director SOP, 6-step Pre-Edit Funnel, aesthetic guardrails, and 5 industry editing templates.
- **[references/editorial-craft.md](references/editorial-craft.md)** — 1-page visual & audio guardrails quick card.
- **[references/draft-v1-cheat-sheet.md](references/draft-v1-cheat-sheet.md)** — Draft v1 schema, L3/L2/L1 rules, animation syntax, and `validate` error-code table.
- **[references/presets-and-effects.md](references/presets-and-effects.md)** — Workflow/export presets, preflight rules, and `.yafx` effect/transition parameters.
- **[references/recipes.md](references/recipes.md)** — End-to-end Edit Scripts + validated Draft v1 JSON recipes.
