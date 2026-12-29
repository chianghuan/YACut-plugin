# YACut Visual & Audio Guardrails — Thin Quick Card

> **Canonical Craft Source**: Load **`yacut-craft`** whenever available for the full **Fast/Full Director SOP**, **6-Step Pre-Edit Funnel**, and **5 Industry Templates** (`talking-head`, `vertical-reel`, `vlog`, `brand-promo`, `tutorial-screencast`). Use this 1-page card as the non-negotiable quick checklist during planning and Step 6 frame checks.

---

## 1. Aspect-Ratio & Resolution Integrity (`scale <= 1.8x`)
- **Hard Scale Ceiling**: Never zoom `> 1.8x` to force-fill mismatched orientations (`16:9 ↔ 9:16`); protect `>= 1080p` sharpness on screen recordings and UI/code text.
- **`16:9` / `2.35:1` into `9:16` (Default = 3-Zone Framed Vertical Layout)**: Keep the wide hero shot uncropped in the center (`scale: 1.0, x: 0.0, y: 0.0` on `layer: 1`, optional dark `opacity: 0.25–0.35` backdrop copy on `layer: 0`), hook/title in the upper zone, and captions in the lower zone.
- **Stray `9:16` in `16:9`**: Exclude from fast landscape montages, or present essential story clips via `2-up/3-up` split-screen or centered `scale: 1.0` over a dimmed backdrop (never raw black pillarboxes).

## 2. Typography, Motion Restraint & Safe Zones
- **Palette & Legibility**: **1 neutral text color** (`#FFFFFFFF`) + **at most 1 restrained accent**; `>= 28 px` on `1080p` with `>= 4.5:1` contrast (dark pill `#000000AA` or `2–3 px` stroke). Hold stationary text post-entrance for `(words / 3) + 1.0 s` (`(chars / 4.5) + 1.0 s`); use monospace fonts or fixed-edge anchors for live numbers and real word timestamps (`words[]` / `.asr.json`) for karaoke.
- **Motion & `.yafx` Restraint**: Default to clean hard cuts; keep 1–2 cohesive external `.yafx` transition styles when declared, fade titles out *before* transitions (`ease_out` in / `ease_in` out, scale from `0.92 → 1.0`), and sync *small local accents* (never whole-frame zoom/flash spam) to beats.
- **Safe Zones**: Never cover faces or active UI cursors/terminals. On `9:16`, keep titles **below top `12%`**, captions **above bottom `16%–20%`**, and clear of the **rightmost `12%–15%`** (`1–2` balanced subtitle lines max).

## 3. Unified Speech Padding & Clean Section Audio
- **Speech Breath Margins (By Signal Source)**:
  - Cutting against `audio analyze` waveform/silence edges: **`40–80 ms`** breath padding.
  - Cutting from word-level ASR timestamps: **`80–120 ms` pre-onset** / **`150–220 ms` post-offset** (protects soft leading syllables). Add **`15–30 ms`** splice `fade_in`/`fade_out`, and never truncate mid-word/mid-sentence.
- **Dialogue Leveling & 2-State BGM**: Level spoken clips via `volume = 10 ^ ((target_lufs - measured_lufs) / 20)`. Use a **2-state section BGM envelope** (`0.05–0.10` linear under speech sections with `< 0.8 s` pause hysteresis; `0.40–0.70` on visual montages) and `-14 LUFS` (`-16 LUFS` podcast) master export presets.

## 4. Honest Pushback & Step 6 Composition Veto List
Flag real asset/aspect/duration conflicts upfront and **never fabricate unrecorded facts, emotions, or metrics** in captions. **FAIL Step 6** on representative frames (`1` overview sheet + `1–3` key frames) if:
- [ ] Main subject or UI text is cropped off-frame, cut in half, or blurry (`scale > 1.8`).
- [ ] Text/PiP overlaps a face or active UI target, clips at canvas edges, collides with `9:16` UI chrome, or lacks `>= 4.5:1` contrast.
- [ ] Composition shows accidental raw pillarboxes, dead black title slates, frozen last-frame padding, muddy overlapping effects, or washed-out unconverted Log/HDR color.
