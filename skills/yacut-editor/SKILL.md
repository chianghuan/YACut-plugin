---
name: yacut-editor
description: >-
  Edit, analyze, plan, validate, visually inspect, and export multi-track
  video, audio, rich-text titles, subtitles, color-managed HDR/Log footage,
  and .yafx GPU effects/transitions using the local YACut CLI (`yacut`). Use
  whenever the user asks to cut, trim, merge, speed-change, subtitle, grade,
  add transitions or text animations to videos/audio, or inspect/fix a YACut
  Draft v1 JSON.
license: MIT
compatibility: >-
  Requires the local `yacut` CLI binary on PATH (installed separately from
  https://github.com/chianghuan/YACut-cli). Works offline on macOS, Linux, and
  Windows with terminal execution access.
metadata:
  author: Jiang Huan
  version: "0.1.0"
  repository: https://github.com/chianghuan/YACut-plugin
  engine_repository: https://github.com/chianghuan/YACut-cli
---

# YACut Video Editor Skill

Drive the local `yacut` CLI to perform deterministic, color-managed, multi-track video and audio editing via **YACut Draft v1 JSON**.

> **Core Principle**: Never jump straight from raw file paths to `draft.json`.
> Always **perceive** the media (metadata + visual contact sheet + audio analysis) → **plan** an explicit **Edit Script** → **author** `draft.json` from that script → **validate** → **visually inspect** rendered frames → **open YACut Review Deck** (`open_preview` or `yacut preview-server`) for live playback & annotation review → **export**.

---

## Standard 7-Step Editing Workflow

### Step 1 — Environment & Preset Discovery

Before any edit, verify that `yacut` is available and inspect host capabilities (GPU renderer, hardware encoders, OCIO, GPL/commercial codec flavor):

```bash
yacut doctor --json
yacut presets --json
```

- **If `yacut` is not found on `PATH`**: Stop and inform the user to install `yacut` from [YACut.CLI](https://github.com/chianghuan/YACut-cli) and add it to `PATH`. **Never** run remote `curl | sh` installers or download binaries without explicit user consent.
- Always pass `--json` so stdout returns a structured envelope: `{"ok": true, "command": "...", "data": {...}}` (or `{"ok": false, "error": {...}}`).

### Step 2 — Multimodal Media Understanding (Coarse-to-Fine)

Inspect input assets **efficiently** before deciding cuts, framing, or timing. **Never dump dense frame sequences across an entire long video** — use cheap metadata/audio signals first, then bounded visual sampling:

1. **Technical metadata (`probe`)** — always run first; check display dimensions, `rotation_cw`, rational FPS, duration, color primaries/transfer (SDR vs HDR10/HLG/Dolby Vision), audio channels/sample rate, and subtitle streams:
   ```bash
   yacut probe media/clip.mp4 --json
   ```
2. **Audio & rhythm signals (`audio analyze` / optional `extract-audio`)** — run before heavy visual inspection whenever audio carries structure (speech, music beats, ambient cues):
   ```bash
   yacut audio analyze media/clip.mp4 --silence-db -40 --min-silence-ms 300 --json
   ```
   - Only when speech content drives the edit (e.g., talking-head, interview, or auto-subtitling), extract 16 kHz mono WAV for ASR/transcription:
     ```bash
     yacut extract-audio media/clip.mp4 -o work/speech_16k.wav --preset audio_asr_16k_wav --json
     ```
3. **Coarse-to-Fine Visual Sampling (`inspect-video`)** — do **not** review the whole film frame-by-frame:
   - **Coarse overview (1 sheet per source asset)**:
     - Clips `<= 60s`: one `3x2` or `3x3` JPEG contact sheet (`6–9` frames).
     - Clips `> 60s`: at most one `4x3` JPEG overview sheet (`12` frames) to grasp shot types, framing, lighting, orientation, and safe areas.
     ```bash
     yacut inspect-video media/clip.mp4 -o work/sheet_clip.jpg --contact-sheet 3x3 --format jpg --json
     ```
   - **Signal-guided zoom-in (only when needed)**: Use timestamps from `audio analyze`, ASR, or the user's request to grab **1–3 targeted frames** (`--at <ms>`) or a short local window (`--range <start:end:step>`) around ambiguous cuts or key moments.
   - Open and visually read the generated image(s) before planning.

4. **Synthesize Asset Understanding & Classify Content Type**:
   Record a concise **Asset Understanding Log** (what happens in each asset, usable takes, visual composition/safe zones, audio characteristics, rotation/HDR notes) and **classify the content genre & editorial driver** from what you actually observed + the user's prompt (e.g., *speech/tutorial*, *music montage/vlog*, *product promo/ad*, *narrative/documentary/cinematic*, or *motion-graphic overlay*).

### Step 3 — Adaptive Editorial Content Planning (Edit Script)

**Always read [references/editorial-craft.md](references/editorial-craft.md) and produce an explicit Edit Script BEFORE writing `draft.json`.** Dynamically choose the editorial grammar to match the classified content type and user goal — **never apply one genre's habits blindly to another, and never force an ugly crop or clashing effect just to check a box**:

| Detected Content Type | Primary Driver | Editorial & Audio Strategy |
| :--- | :--- | :--- |
| **Speech / Talking-Head / Tutorial / Interview** | Spoken semantics & clarity | Trim only unwanted dead air or bad takes (keep natural 40–80 ms breath padding and 15–30 ms audio fades); cover jump cuts with B-roll or subtle scale punch-in; add clear subtitles. |
| **Vlog / Travel / Music Montage / Highlights** | Visual motion & musical rhythm | Align cuts to energy peaks/beats from `audio analyze` and complementary shot scales from contact sheets; mute noisy camera audio (`has_audio: false`) or blend ambient room sound; use purposeful speed changes and transitions. |
| **Product Demo / Promo / Commercial** | Hook & message arc | Strong visual hook in first 2–3 s, crisp pacing, animated callout titles/highlights in safe zones, consistent brand color/LUT, clear CTA end card. |
| **Narrative / Documentary / Cinematic / Multi-Cam** | Story, emotion & atmosphere | **Preserve natural pauses and room tone** (do NOT aggressively cut silence); favor J-cuts/L-cuts, scene-referred color management (`aces_2_0_cinema` / IDT LUTs), and restrained transitions. |
| **Motion Graphics / Lower-Third / Sticker** | Design & timing precision | Transparent canvas (no opaque background clip), crisp easing curves, `.yafx` filters, alpha export (`alpha_webm_vp9` / `master_prores_4444_alpha`). |

Include these sections in your **Edit Script**:
1. **Deliverable Spec**: target canvas (`width x height` or `preset + aspect`), `--workflow`, `--preset`, target duration, and loudness target (e.g., `-14 LUFS` for YouTube/TikTok/Bilibili, `-16 LUFS` for podcast, or none for masters).
2. **Shot List & Timeline Table**:
   | # | Timeline `[start, end)` ms | Asset | Source `in` ms | Speed / Rev | Purpose / Visual Beat | Transition & Handle Margin |
   |---|---|---|---|---|---|---|
   - Verify source budget: `source_span = (end - start) * speed`, plus unused handle on both sides for `layout: "handle"` transitions.
3. **Audio Plan** (adapted to content type): primary dialogue/ambient handling, fades, BGM volume/ducking keyframes, and `has_audio: false` where source audio should be suppressed.
4. **Overlay, Title, Subtitle & Effect Plan**: wording, safe-zone placement (avoid platform UI chrome on 9:16), L1 `spans[]`, L2 `.yafx` filters/transitions (with exact UTF-32 `[start, end)` indices for partial-span text effects), and subtitle strategy.
5. **Verification Checkpoints**: list **2–4 specific timestamps (ms)** to inspect in Step 6 (e.g., transition midpoint, title peak, longest subtitle wrap, color/LUT look).

> For open-ended or creative edits, briefly present the Edit Script to the user for confirmation before generating `draft.json`. For explicit, self-contained requests, document the Edit Script in your plan and proceed directly to Step 4.

### Step 4 — Declarative Draft v1 Authoring

Translate the Edit Script 1-to-1 into `draft.json`:

- Consult [references/draft-v1-cheat-sheet.md](references/draft-v1-cheat-sheet.md) for exact field names, coordinate systems, and L1/L2/L3 hot-reload boundaries.
- Consult [references/presets-and-effects.md](references/presets-and-effects.md) for all 5 workflow presets, 17 export presets, and official `.yafx` package parameters.
- Consult [references/recipes.md](references/recipes.md) for tested, copy-pasteable patterns.
- **Iterative edits**: When refining position, scale, opacity, blend mode, volume, fades, text styling, or effect args after the initial draft, modify only L1 `params` — do not rewrite L2 `tracks` or L3 `assets` unnecessarily.

### Step 5 — Offline Validation & Auto-Repair

**Never export without validating first.** Run `validate` with the exact `--resource-root`, `--workflow`, and `--preset` you plan to export with:

```bash
yacut validate draft.json --resource-root . --workflow sdr_rec709 --preset youtube_1080p_sdr --json
```

- Inspect every diagnostic in `data.issues` (RFC 6901 JSON Pointer `path`, `severity`, `code`, `message`, `hint`).
- Fix all `error` diagnostics (and resolve actionable `warning`s such as SDR-to-HDR mismatch, aspect-ratio mismatch, or speed out of `[0.25, 4.0]`) until `ok: true` and exit code is `0`.
- See [references/draft-v1-cheat-sheet.md](references/draft-v1-cheat-sheet.md#validation-error-codes--fixes) for exact fixes by `code`.

### Step 6 — Visual & Audio Self-Inspection (Targeted, Not Full-Film)

Render **at most 1 overview contact sheet** (`3x3`, JPEG) of the compiled draft plus **2–4 targeted `--at <ms>` frames** strictly at the **Verification Checkpoints** from your Edit Script (valid `inspect-video` flags: `--at`, `--range`, `--keyframes`, `--contact-sheet`, `--format`, `--resource-root`, `--json`; do not pass `--cpu` or `--workflow`):

```bash
yacut inspect-video draft.json --resource-root . -o work/preview_sheet.jpg --contact-sheet 3x3 --format jpg --json
yacut inspect-video draft.json --resource-root . --at 1500 -o work/check_1500ms.png --format png --json
```

**Visual & Aesthetic Inspection Checklist (Veto Gate — "not black" is NOT a pass)**:
- **Subject readability & framing**: Main subject is complete, sharp, and clearly readable — **fail immediately** if excessive scaling (`> 1.8x`) blurred the shot or cropped out faces/action (switch to 3-Zone Framed Layout or native aspect).
- **Orientation & layout**: No unexpected rotation, unintentional clipping, or awkward black voids.
- **Titles & subtitles**: Cohesive palette, readable contrast (stroke/pill box), no edge overflow, never covering faces/primary action, clear of 9:16 top (`12%`) / bottom (`16%`) / right (`12%`) UI zones (use `--format png` for fine text/alpha edges).
- **Transitions & `.yafx` restraint**: Clean blend at midpoint, no visual clash with titles, no muddy/cheap over-processing.
- **Color & exposure**: Log footage has proper IDT LUT applied; no washed-out HDR-in-SDR frames.

If **any** check fails, fix the composition/L1 `params` (or honestly report unresolvable source conflicts to the user) and re-inspect **only the affected checkpoint timestamp** (`--at <ms>`) before exporting.

### Step 6.5 — YACut Review Deck & Annotation Feedback Loop (`open_preview` / `get_review_notes`)

Immediately after `draft.json` passes `yacut validate` (and any visual checkpoint check), **always** open or refresh **YACut Review Deck** so the user can watch real-time playback and leave canvas annotations:

1. **Antigravity (`aux_pane` MCP App)**:
   - Call `open_preview(draft_path, resource_root)`. Antigravity automatically focuses and updates the right-side **YACut Review Deck** pane (`aux_pane`).
2. **WorkBuddy (`present_files` right results pane)**:
   - Call `open_preview(draft_path, resource_root)` to start/reuse the local `yacut preview-server`, load the draft, and retrieve `previewUrl` (`http://127.0.0.1:<port>/?token=<token>`).
   - Immediately open `previewUrl` in WorkBuddy's right results pane via `present_files([previewUrl])` (do **not** embed an MCP App webview inside the conversation stream).
3. **Doubao Office (豆包办公) & Other Agents (Trae / Claude Code / Cursor / Codex)**:
   - **Preferred (when `open_preview` MCP tool is available)**: Call `open_preview(draft_path, resource_root)` to start/reuse the local `yacut preview-server`, load the draft, and get `previewUrl` (`http://127.0.0.1:<port>/?token=<token>`). Open `previewUrl` in the host's right preview/browser panel if supported, or present `previewUrl` directly as a clickable link for the user to open in their browser.
   - **CLI Fallback (when `open_preview` MCP tool is NOT available in the current session)**: Locate `mcp/preview.html` inside this plugin/skill directory (`../../mcp/preview.html` or `./mcp/preview.html`) and start `yacut preview-server` directly in the background:
     ```bash
     yacut preview-server --draft <draft.json> --resource-root <dir> --static-html <path-to-preview.html> --idle-timeout-sec 120
     ```
     Read the first stdout JSON line `{"port":<port>,"token":"<token>","pid":<pid>}` and give the user the live URL `http://127.0.0.1:<port>/?token=<token>` (or open it in the default browser).
4. **Pulling & Resolving Canvas Review Notes (All Hosts)**:
   - In YACut Review Deck, users can **left-click** (pin), **left-drag** (auto-smoothed closed lasso), or **right-drag / `Shift`+drag** (rectangle) on the video canvas to record edit notes; all notes sync live to the running `yacut preview-server`.
   - Whenever the user clicks **「马上修改」** or asks you to check their review notes:
     - Call **`get_review_notes`** (MCP tool) to fetch the full structured list (draft path, timecode, pin/box/lasso coordinates & contour, note text). *(In CLI fallback mode without MCP, send `{"type":"get_review_notes"}` over `ws://127.0.0.1:<port>/ws?token=<token>`.)*
     - Apply the requested edits (preferring L1 `params` when topology is unchanged), re-run `yacut validate`, reload **YACut Review Deck** via `open_preview` (plus `present_files` on WorkBuddy, or WS `{"type":"load",...}` in CLI fallback), and call **`clear_review_notes`** to clear the resolved markers from the canvas.

### Step 7 — Compliant Delivery Export & Final Check

Export with explicit `--workflow` and `--preset` (stdout emits JSON Lines progress events followed by a final `"event": "result"` line):

```bash
yacut export draft.json -o out/final.mp4 --resource-root . --workflow sdr_rec709 --preset youtube_1080p_sdr --json
```

- Use `--in <ms>` / `--out <ms>` for quick partial test renders before exporting long timelines.
- Use `--cpu` only if diagnosing GPU driver issues on a headless host.
- After export succeeds, run `yacut probe out/final.mp4 --json` to confirm final resolution, FPS, duration, codec, and audio streams match the Edit Script.

---

## CLI Exit Codes & JSON Contract

| Exit Code | Meaning | Action |
| :---: | :--- | :--- |
| `0` | Success | Parse `data` (or final JSONL `event == "result"` for `export`) |
| `1` | Runtime / I/O / codec error | Inspect `error.code` and `error.message`; check disk, codec availability (`doctor`), or retry with `--cpu` |
| `2` | Invalid CLI arguments or unknown preset | Fix flags; re-check `yacut presets --json` |
| `3` | Draft validation or preset preflight failure | Fix every `error` in `issues[]` using JSON Pointer `path` |
| `4` | Cancelled | Safe to retry or resume |

---

## Critical Guardrails & Common Pitfalls

1. **Relative POSIX Paths Only**: All `assets` and `idt.lut` paths must be relative POSIX paths from `--resource-root` (e.g. `"media/a.mp4"`, `"../shared/font.ttf"`). **Never** use leading `/`, Windows backslashes `\`, drive letters (`C:`), or `content://` URIs.
2. **Three Distinct Time Coordinate Systems**:
   - `tracks[].clips[].timeline.{start, end}`: **timeline integer ms** (`[start, end)`, `start >= 0`, `end > start`).
   - `params.clips.*.keyframes[].t` & `params.tracks.*.keyframes[].t` & clip `effects` arg keyframes: **clip-local ms** (`0` = start of clip).
   - Transition `params.effects.<transition_id>.args.*.keyframes[].t`: **normalized progress `[0.0, 1.0]`** (`0.0` = transition start, `1.0` = transition end).
   - Keyframe `t` values must be **monotonically non-decreasing**.
3. **Omit `source.out`**: Specify only `"source": { "in": <ms> }`. End point is automatically derived as `in + (timeline.end - timeline.start) * speed`.
4. **L2 `clip.effects[]` vs L1 `text_style.spans[]`**:
   - Styled text overrides (color, `font_size_scale`, stroke) belong in L1 `params.clips.<id>.text_style.spans[]`.
   - Partial-span `.yafx` GPU filters on text clips belong in **L2 `clip.effects[]`** with 0-based UTF-32 code-point half-open range `[start, end)` — never inside `spans[]` (triggers `SPAN_EFFECTS_NOT_ALLOWED_IN_L1`).
5. **Transition Adjacency & Handle Margin**: `from_clip` and `to_clip` must be logically adjacent (`from.end == to.start`) on the same video track. In `layout: "handle"` (default), ensure both source clips have enough unused source footage beyond the cut point (or explicitly set `overflow: "freeze_edge"`).
6. **Color & License Preflight**:
   - Never export `youtube_4k_hdr10` or `mobile_hdr_hlg` from an SDR workflow (`sdr_rec709`); switch `--workflow` to `hdr_bt2020` or `aces_2_0_cinema`.
   - On commercial builds (`allow_gpl_codecs: false` in `doctor`), hardware encoders are preferred; for royalty-free software fallback use `web_modern_av1` or `proxy_prores`.
7. **Center-Zoom Offset on Video/Image Clips**: When scaling a `video`/`image` clip (`scale > 1.0`, e.g., filling a 9:16 canvas with 16:9 footage), set `x = -(scale - 1.0) * 0.5` and `y = -(scale - 1.0) * 0.5` to keep the subject centered; otherwise the frame expands off the bottom-right edge.
8. **Never Overwrite Source Media**: Always write working files (`draft.json`, contact sheets, extracted WAVs) and final exports to dedicated output paths, never in place over source files.

---

## Reference Documentation

Load these on demand as needed:
- **[references/editorial-craft.md](references/editorial-craft.md)** — Aspect-ratio integrity (3-Zone Framed Vertical Layout vs crop ceiling), editorial restraint (anti-AI-slop), typography/color discipline, honest conflict pushback, and subject-readability veto gates.
- **[references/draft-v1-cheat-sheet.md](references/draft-v1-cheat-sheet.md)** — Complete Draft v1 schema, L3/L2/L1 rules, animation syntax, and `validate` error-code fix table.
- **[references/presets-and-effects.md](references/presets-and-effects.md)** — All 5 workflow presets, 17 export presets, preflight compatibility rules, and official `.yafx` effect/transition parameters.
- **[references/recipes.md](references/recipes.md)** — End-to-end Edit Scripts + validated Draft v1 JSON recipes for common workflows.
