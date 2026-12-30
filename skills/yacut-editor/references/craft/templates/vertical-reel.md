# Industry Template: 9:16 Vertical Reel / Montage (9:16 竖屏混剪)

Best for Douyin / TikTok / Instagram Reels / YouTube Shorts highlight reels, music-driven montages, event recaps, travel bursts, and mixed-aspect clips where **immediate visual hook and musical rhythm** drive completion rate.

> Inherits Tier-1 guardrails from [aesthetic-guardrails.md](../aesthetic-guardrails.md) (`scale <= 1.8x`, `>= 4.5:1` contrast, `scale 0.92→1.0`, reading holds, `9:16` safe zones, zero whole-frame beat spam).

---

## 1. Deliverable Spec
- **Aspect Ratio**: `9:16` (`1080x1920`).
- **FPS**: `30` or `60 fps` (match dominant source; prefer `30 fps` when mixing `24/30 fps`).
- **Duration & Loudness**: Driven by musical phrase landmarks & curated highlights (`12–60 s`, resolving on a bar). Target `-14 LUFS`, True Peak `<= -1.0 dBTP`.

---

## 2. Structure & Pacing Breakdown

| Section | Musical / Structural Landmark | Shot Rhythm | Editorial Goal |
| :--- | :--- | :--- | :--- |
| **Visual Hook (开场爆点)** | Opening bar (`~1.5–2.5 s`) | `1` hero shot | Most striking motion/reveal + 3–7 word hook title that fades out *before* the drop. |
| **Build-Up (铺垫蓄力)** | Pre-drop musical rise (`× K` shots) | `1.2–2.2 s`/shot | Fit shot count squarely to the track's real pre-drop riser; alternate Wide → Medium → CU. |
| **Beat-Drop Montage (高潮卡点)** | Chorus / Drop phrase(s) (`× M` cuts) | `0.6–1.4 s`/shot | Cut **`0–50 ms` ahead** of primary beats/transients (`>= 0.45 s` floor); match motion direction across cuts. |
| **Resolve / Loop / CTA (收尾)** | Final bar / chord decay | `1` shot (`2.5–4.0 s`) | Let final hero frame breathe on resolving chord, optional clean CTA or frame-0 loop. |

---

## 3. 3-Zone Mixed-Aspect Framing (`scale <= 1.8x`)
- **Native `9:16`**: Full bleed (`scale: 1.0`). **`4:3` / `1:1`**: Moderate center-crop only if `scale <= 1.8x` and sharp.
- **`16:9` / `2.35:1` (Default = 3-Zone Framed Vertical Layout)**:
  - **Layer 0 (Optional Backdrop)**: Dimmed backdrop copy (`opacity: 0.25–0.35`) replacing raw black bars.
  - **Layer 1 (Hero Shot)**: Full uncropped landscape clip centered at `scale: 1.0`, `x: 0.0`, `y: 0.0`.
  - **Upper Band (`12%–26%` from top)**: Crisp title / topic tag.
  - **Lower Band (`68%–82%` from top)**: Punchy captions / lyrics / beat labels above bottom platform UI chrome.

---

## 4. Cut Grammar, Selective Cutouts & Unified Look
- **Hard Cuts on Beat**: 80–90% clean hard cuts timed to musical transients.
- **Purposeful Speed Ramps**: Smooth `0.5x` slow-mo on high-FPS (`60/120 fps`) hero action, or `1.5x–2.0x` on walking/establishing motion—avoid choppy `0.5x` on `24 fps`.
- **Signature `.yafx` Transitions (`1–2` max, `200–400 ms`)**: Reserve for structural moments (beat drop or major scene switch—directional whip/wipe, exposure bloom, prism split, or mask reveal), always clearing opening titles beforehand.
- **Restraint & Unified Grade**: Sync hard cuts or small local accents (caption highlight, badge pop) to beats—never pulse/zoom the whole canvas per drum hit. Reserve a bold `1–3` word **Track Matte cutout** (`tracks[].matte`) for at most the opening hook or beat-drop title, and apply **one unified adjustment layer** for the reel's shared color look across rapid montage cuts.

---

## 5. Audio & Beat-Anchored Workflow
- **Analyze Beats & Scenes First**: Run **`audio-inspect` (`--beats`)** on the BGM upfront for **BPM, beat timestamps, and energy drops**, and **`video-inspect` (`--contact-sheet auto --by-scene`)** on multi-shot reels to cast Hero moments fast. Trim dead musical intros; anchor Hook exit, Build-Up span, and Beat-Drop cuts directly to measured beats/drops rather than guessing intervals.
- **Camera Audio Hygiene**: Mute windy B-roll (`has_audio: false`); keep selective tactile foley (engine rev, waves, espresso pour) at `-14` to `-20 dB` with `100 ms` fades. Fade BGM out cleanly over `800–1500 ms` on a natural bar ending.

---

## 6. Safe Zones & Typography (`9:16`)
- Enforce `9:16` margins (`aesthetic-guardrails.md` §3: top `> 12%`, bottom `> 18%`, right `> 14%`; `reels-ads` bottom `> 35%` for paid ads). Use 1 neutral white (`#FFFFFFFF`) + at most 1 footage-derived accent; word-by-word karaoke only with real word timestamps and stationary line layout.

---

## 7. Genre-Specific Anti-Patterns (Avoid)
- ❌ Putting a different flashy transition on every 1-second cut.
- ❌ Cropping `2.35:1` footage `4.2x` into `9:16` (blurry blobs).
- ❌ Letting titles overlap the beat-drop transition or collide with TikTok/Douyin UI chrome.
- ❌ Leaving raw windy mic audio underneath the music track.

---

## 8. Elastic Phase Skeleton & Event Checkpoints

Derive `[start, end) ms` from **measured BPM, beat timestamps, and energy drops (`audio-inspect --beats`) plus curated Hero clip count**:

| Phase / Slot & Cardinality | Shot Rhythm | Duration Driver | Framing, Audio & Effect Grammar |
|---|---|---|---|
| **Visual Hook** (`1` hero) | `1.5–2.5 s` | Opening bar + hook title reading hold (exits pre-cut) | Native `9:16` or 3-Zone; sound on sec `0–1`; hard cut |
| **Build-Up** (`× K` rising) | `1.2–2.2 s`/shot | Exact span from hook end to measured Drop transient | Wide → Medium → CU; mute windy mic; selective `-14` to `-20 dB` foley |
| **Beat-Drop Montage** (`× M`) | `0.6–1.4 s`/shot (`>= 0.45 s`) | Chorus/drop bars & curated high-energy shots | `1–2` signature `.yafx` transitions (`200–400 ms`) on drops; hard cuts `0–50 ms` early + high-FPS `0.5x` accents |
| **Resolve / Loop** (`1` shot) | `2.5–4.0 s` | Final chord decay + stationary CTA hold | Calm hero frame clear of `9:16` UI; `800–1500 ms` bar-aligned BGM fade or frame-0 loop |

**Representative Checkpoints (1 Overview Sheet + 1–3 Frames)**:
1. **Hook title & 3-Zone layout** — Verify margins via `video-inspect --safe-area vertical-9x16` (or `reels-ads`) and balanced wide-clip framing.
2. **Zoomed / cropped montage shot (`scale > 1.0`)** — Subject centered, sharp (`scale <= 1.8x`), unobstructed by captions.
3. **Closing CTA / resolve** — Bottom safe-zone clearance, `>= 4.5:1` contrast, consistent adjustment-layer look.
