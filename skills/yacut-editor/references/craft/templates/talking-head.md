# Talking-Head Fast Cut (口播快剪)

For knowledge sharing, founder updates, reviews, and educational shorts where **spoken clarity and idea density** drive retention.

## 1. Deliverable Spec
- **Canvas & FPS**: `9:16` (`1080x1920`) for Douyin/TikTok/Reels/Shorts; `16:9` (`1920x1080`) for YouTube/Bilibili. Match source FPS (`30 fps` standard; `60 fps` only if source is `60 fps`).
- **Duration & Loudness**: Follows pruned spoken argument density (`30–90 s` short-form; `3–10+ min` long-form). Target `-14 LUFS` (short/web) or `-16 LUFS` (lecture/podcast).

## 2. Structure & Elastic Phase Skeleton
Derive `[start, end) ms` from breath-padded speech clauses and argument-block count (`N`):

| Phase & Cardinality | Weight / Cadence | Editorial Goal, Framing & Overlay Grammar |
| :--- | :--- | :--- |
| **Hook (黄金开场)** (`1–2` clauses) | `~1.5–3.5 s` (`1` setup) | Open on the sharpest claim, counter-intuitive question, or promised outcome—cut *"大家好，今天我们来聊…"* filler unless requested. `1.0x` (or 3-Zone); hook headline clears forehead; hard cut. |
| **Problem / Stakes** (`1–2` sentences) | `~8%–15%` · `3–6 s` | Frame stakes concisely (`> 350 ms` dead air pruned) with `1.12x` eye-line punch-in or crisp keyword card; `15–30 ms` splice micro-fades. |
| **Core Argument Blocks (干货主体)** (`× N`: *Claim → Mechanism → Proof → Takeaway*) | `~70%–80%` · refresh every `4–7 s` | Group speech into `2–4` (short) or `3–7` (long) semantic blocks—never trigger random animations per subtitle line. Vary speaker presence (full → L-cut B-roll/vector chart → side card); `.yafx` (`250–400 ms`) *only* at major chapter switches. |
| **Summary & CTA (收尾引导)** (`1–2` sentences) | Steady + `500–800 ms` tail | One memorable takeaway + single safe-zone CTA (follow/comment/link) on a clean `1.0x`/`1.12x` frame; smooth BGM fade. |

## 3. Cut Grammar & Speaker Choreography
- **Dead-Air & Stumble Pruning**: Run `audio-inspect` (silence scan + word-level ASR) to trim silences `> 300–400 ms` and NG takes (split mid-sentence fillers; keep final clean take; enforce breath padding & `15–30 ms` micro-fades).
- **Jump-Cut Coverage**:
  - **Eye-Line Punch-In**: Alternate `1.00x` and `1.12x–1.18x` centered on the speaker's eye-line (eyes near upper-third, `scale <= 1.8x`).
  - **L-Cut B-Roll / Skia Graphic Proof (`2–5 s`)**: Keep voice continuous over B-roll, a clean procedural vector chart/callout (`type: "graphic"`, `<= 2` elements), or demo clip, returning on a new sentence (never freeze a short demo's last frame).
- **Anti-Monotony & Lead/Yield**: Rotate full-frame speaker → split-screen/side card → optional rounded-card **Track Matte** corner presenter window instead of parking a static corner avatar all video; keep **eyes, mouth, and chin** clear. Reframe/yield the speaker *before* a large evidence card lands; avoid adjacent identical layouts, `A-B-A-B` loops, or `> 4 s` static holds without new reading value. **95%+ clean hard cuts.**

## 4. Audio, Subtitles & Safe Zones
- **Dialogue First**: Voice at `-14` to `-16 LUFS`. Optional understated BGM (lo-fi/minimal pulse) strictly at **`-26` to `-32 dB`** under speech (`300 ms` intro/outro ramps). At most **1 subtle pop/tick** (`-18` to `-22 dB`) on key badge/chapter entrances—no whoosh spam.
- **Landscape-in-`9:16` & Subtitles**: Default to **3-Zone Framed Vertical Layout** if cropping wide `16:9` speakers exceeds `1.8x` or slices gestures/visual aids (center-crop only on sharp 4K sources, `scale <= 1.8x`). Use 1 neutral subtitle color (`#FFFFFFFF`) + at most 1 accent (e.g. `#FFD166FF`) for `1–2` keywords per sentence on a dark pill (`#000000A6`) or `2–3 px` stroke. Top titles clear forehead; lock subtitle baseline across sentences (shift to upper safe band *only* across an entire bottom-heavy demo segment).
- **Avoid**: `0 ms` zero-breath "machine-gun" cuts; bouncing rainbow word-by-word karaoke over faces; `3.16x` blurry 1080p-to-`9:16` zooms; loud upbeat BGM drowning explanations.

## 5. Verification Checkpoints
1. **Hook headline**: Safe-zone margin and clean clearance above speaker's forehead/eyes.
2. **Speaker + B-roll / side card**: `scale <= 1.8x` sharpness; presenter window keeps eyes, mouth, and chin unobstructed.
3. **Longest 2-line subtitle & CTA**: `video-inspect --safe-area` / `--show-bounds` plus `audio-inspect` (`audio at`) verifying VO/BGM ducking headroom.
