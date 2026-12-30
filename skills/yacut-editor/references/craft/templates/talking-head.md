# Industry Template: Talking-Head Fast Cut (口播快剪)

Best for knowledge sharing, founder updates, commentary, reviews, and educational shorts where **spoken clarity and idea density** drive viewer retention.

> Inherits Tier-1 guardrails from [aesthetic-guardrails.md](../aesthetic-guardrails.md) (`scale <= 1.8x`, 3-Zone framing, `>= 4.5:1` contrast, `9:16` safe zones, reading holds) and [pacing-and-storyboard.md](../pacing-and-storyboard.md) (speech breath margins & `15–30 ms` splice micro-fades).

---

## 1. Deliverable Spec
- **Aspect Ratio**: `9:16` (`1080x1920`) for Douyin / TikTok / Reels / Shorts; `16:9` (`1920x1080`) for YouTube / Bilibili.
- **FPS**: Match source (`30 fps` standard; `60 fps` only if source is `60 fps`).
- **Duration & Loudness**: Derived from pruned spoken argument density (`30–90 s` short-form; `3–10+ min` long-form). Target `-14 LUFS` (short/web) or `-16 LUFS` (lecture/podcast).

---

## 2. Structure & Pacing Breakdown

| Section | Structural Span | Editorial Goal & Execution |
| :--- | :--- | :--- |
| **Hook (黄金开场)** | First `1–2` clauses (`~1.5–3.5 s`) | Open on the sharpest claim, counter-intuitive question, or promised outcome—cut *"大家好，今天我们来聊…"* filler unless requested. |
| **Setup / Problem** | `1–2` tight sentences (`~8%–15%`) | Frame the pain point/stakes concisely with a crisp keyword card or chapter label. |
| **Core Points (干货主体)** | `× N` argument blocks (`~70%–80%`) | Group sentences into **semantic argument blocks** (*Claim → Mechanism → Proof → Takeaway*; `2–4` short, `3–7` long)—never trigger random animations per subtitle line. Refresh framing every **`4–7 s`** via B-roll, cards, or subtle `1.10x–1.16x` punch-ins. |
| **Summary & CTA (收尾引导)** | Final takeaway + `1` CTA (`+ 500–800 ms` tail) | One memorable takeaway + single CTA (follow / comment / link); hold `500–800 ms` tail before fade-out. |

---

## 3. Cut Grammar & Speaker Choreography
- **Dead-Air & Stumble Pruning**: Use **`audio-inspect`** (silence scan + word-level ASR) to trim silences `> 300–400 ms` and retakes (split mid-sentence fillers; keep final clean take; enforce standard breath padding & `15–30 ms` micro-fades per `pacing-and-storyboard.md` §5).
- **Jump-Cut Coverage**:
  - **Eye-Line Punch-In**: Alternate `1.00x` and `1.12x–1.18x` centered on the speaker's eye-line (eyes near upper-third, `scale <= 1.8x`).
  - **L-Cut B-Roll / Graphic Proof (`2–5 s`)**: Keep voice continuous over B-roll, a clean procedural vector chart/callout (`type: "graphic"`, `<= 2` elements), or demo clip, returning on a new sentence (never freeze a short demo's last frame).
- **Speaker Choreography & Anti-Monotony**:
  - Vary speaker presence across argument blocks (**full-frame speaker → split-screen / side card → optional rounded-card Track Matte corner presenter window**) instead of parking a static corner avatar all video. Keep **both eyes, mouth, and chin** clear in any small presenter window.
  - **Lead & Yield**: Reframe/yield the speaker window *before* a large evidence card lands; eliminate adjacent identical layouts, `A-B-A-B` loops, or `> 4 s` static holds without new reading value.
- **Transitions**: **95%+ clean hard cuts.** Reserve `.yafx` transitions (`250–400 ms`) strictly for major chapter switches.

---

## 4. Audio & Mixing Discipline
- **Dialogue First**: Voice is the hero (`-14` to `-16 LUFS`).
- **BGM & SFX Restraint**: Optional understated bed (lo-fi / minimal pulse) at **`-26` to `-32 dB`** under speech (`300 ms` intro/outro ramps). At most **1 subtle pop/tick** (`-18` to `-22 dB`) on key badge/chapter entrances—no cartoon whoosh spam.

---

## 5. Visual Layout, Subtitles & Safe Zones
- **Landscape-in-`9:16`**: Use **3-Zone Framed Vertical Layout** whenever cropping wide `16:9` speakers would exceed `1.8x` or slice hand gestures/visual aids; center-crop only on sharp 4K sources (`scale <= 1.8x`).
- **Typography & Baseline Stability**: 1 neutral subtitle color (`#FFFFFFFF`) + at most 1 accent (e.g., `#FFD166FF`) for `1–2` keywords per sentence over a clean dark pill (`#000000A6`) or `2–3 px` stroke. Top titles must clear the speaker's forehead; keep subtitle baseline locked across sentences (relocate to upper safe band *only* across an entire bottom-heavy demo segment).

---

## 6. Genre-Specific Anti-Patterns (Avoid)
- ❌ Chopping speech at `0 ms` with zero breath padding ("machine-gun" cadence).
- ❌ Word-by-word bouncing rainbow karaoke subtitles distracting from the speaker's face.
- ❌ Over-zooming 1080p horizontal talking-head (`3.16x`) into blurry `9:16` mush.
- ❌ Loud upbeat BGM drowning out explanations.

---

## 7. Elastic Phase Skeleton & Event Checkpoints

Derive `[start, end) ms` from **breath-padded speech clauses and argument-block count (`N`)**:

| Phase / Slot & Cardinality | Visual Cadence | Duration Driver | Framing, Audio & Overlay Grammar |
|---|---|---|---|
| **Hook** (`1–2` clauses) | Immediate (`1` setup) | Opening claim + pre-onset margin | `1.0x` (or 3-Zone); hook headline clears forehead; hard cut |
| **Problem / Stakes** (`1–2` sentences) | `3–6 s` | Spoken stakes (`> 350 ms` dead air pruned) | `1.12x` eye-line punch-in or keyword card; `15–30 ms` micro-fades |
| **Argument Blocks** (`× N`: *Claim → Proof → Takeaway*) | Refresh `4–7 s` | Complete point delivery + card reading hold | Vary speaker presence (full → L-cut B-roll/chart → side card); `.yafx` (`250–400 ms`) *only* at chapter switches |
| **Summary & CTA** (`1–2` sentences) | Steady + `500–800 ms` tail | Closing one-liner + stationary CTA hold | Clean `1.0x`/`1.12x` frame; single safe-zone CTA; smooth BGM fade |

**Representative Checkpoints (1 Overview Sheet + 1–3 Frames)**:
1. **Hook headline** — Safe-zone margin and clean clearance above speaker's forehead/eyes.
2. **Speaker + B-roll / side card** — `scale <= 1.8x` sharpness and presenter window keeping eyes, mouth, and chin visible.
3. **Longest 2-line subtitle & CTA** — Verified via `video-inspect --safe-area` / `--show-bounds` plus `audio-inspect` (`audio at`) confirming VO/BGM ducking headroom.
