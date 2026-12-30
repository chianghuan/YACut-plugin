# Industry Template: 9:16 Vertical Reel / Montage (9:16 竖屏混剪)

Best for Douyin / TikTok / Instagram Reels / YouTube Shorts highlight reels, music-driven montages, event recaps, travel bursts, and mixed-aspect clips where **immediate visual hook and musical rhythm** drive completion rate.

---

## 1. Deliverable Spec
- **Aspect Ratio**: `9:16` (`1080x1920`).
- **FPS**: `30 fps` or `60 fps` (match dominant source FPS; prefer `30 fps` when mixing 24/30 fps sources).
- **Typical Duration**: Driven by musical phrase landmarks & curated highlight density (commonly `12–60 s`, resolving cleanly on a musical bar rather than an arbitrary fixed second).
- **Loudness Target**: `-14 LUFS` (True Peak `<= -1.0 dBTP`).

---

## 2. Structure & Pacing Breakdown

| Section | Musical / Structural Landmark | Shot Rhythm | Editorial Goal |
| :--- | :--- | :--- | :--- |
| **Visual Hook (开场爆点)** | Opening bar (`~1.5–2.5 s` perceptual grab) | `1` hero shot | Lead with the single most striking motion, reveal, or contrast. Pair with a concise 3–7 word hook title that fades out cleanly *before* the beat drop. |
| **Build-Up (铺垫蓄力)** | Pre-drop musical rise (`× K` shots to actual Drop) | `1.2–2.2 s` / shot | Stretch or tighten shot count to land squarely on the track's real pre-drop riser/transient. Alternate Wide → Medium → Close-up. |
| **Beat-Drop Montage (高潮卡点)** | Chorus / Drop phrase(s) (`× M` beat cuts) | `0.6–1.4 s` / shot | Cut **`0–50 ms` ahead** of primary beats/transients. Match visual motion direction across cuts when possible. Never cut faster than `0.45 s` unless purely rhythmic flashes. |
| **Resolve / Loop / CTA (收尾)** | Final musical bar / chord decay | `1` settling shot (`2.5–4.0 s`) | Let the final hero frame breathe on the resolving chord. Optional clean end title or seamless audio/visual loop back to frame 0. |

---

## 3. Framing Mixed-Aspect Footage (Strict `<= 1.8x` Rule)
Vertical reels frequently receive `16:9` or `2.35:1` source clips. **Never force-fill wide footage with `3x–4x` zoom**:
- **Native `9:16` clips**: Full bleed (`scale: 1.0`).
- **`4:3` or `1:1` clips**: Moderate center-crop allowed **only** if required `scale <= 1.8x` and visual inspection confirms sharp subject framing.
- **`16:9` or `2.35:1` clips (Default = 3-Zone Framed Vertical Layout)**:
  - **Layer 0 (Optional Backdrop)**: Softly scaled dark backdrop copy (`opacity: 0.25–0.35`) so the canvas feels intentional rather than raw black bars.
  - **Layer 1 (Hero Shot)**: Full uncropped landscape clip centered at `scale: 1.0`, `x: 0.0`, `y: 0.0`.
  - **Upper Band (`12%–26%` from top)**: Crisp title / topic tag.
  - **Lower Band (`68%–82%` from top)**: Short punchy captions / lyrics / beat labels, safely above the bottom `16%–20%` UI chrome.

---

## 4. Cut Grammar & Effect Restraint
- **Hard Cuts on Beat**: 80–90% of cuts should be clean hard cuts timed to musical transients.
- **Speed Ramps (Optional & Purposeful)**: Use smooth `0.5x` slow-motion on high-FPS (`60/120 fps`) hero action moments, or `1.5x–2.0x` on walking/establishing motion—never use `0.5x` on choppy 24 fps footage without intent.
- **Transitions (Select or Generate Signature `.yafx`)**: Reserve **1–2 signature `.yafx` transitions** (`200–400 ms`) for key structural moments (such as the beat drop or major scene switch). Select an existing package or dynamically author a custom `.yafx` transition tailored to the footage's motion vector and palette (e.g., directional whip/motion wipe, exposure flash/bloom, prism/chromatic split, or organic mask/ember reveal)—always ensuring opening titles fade out beforehand so text and transition never collide.
- **One Focal Effect, Selective Cutouts & Unified Look**: Sync hard cuts or small local accents (caption highlight, badge pop) to beats—never bounce, zoom, or flash the entire canvas on every drum hit, never stack color filters + heavy glow + shake + kinetic text simultaneously, and never draw fake bottom playback progress bars that fight platform scrubbers. Reserve a bold `1–3` word **Track Matte cutout** (`tracks[].matte`) for at most the opening hook or beat-drop title, and apply **one unified adjustment layer** for the reel's shared color look across rapid montage cuts rather than duplicating clip filters.

---

## 5. Audio & Mixing Discipline
- **Music Track Drives the Cut (Analyze Beats & Drops First)**: Analyze the BGM track upfront for **BPM, beat timestamps, and energy drops**; start the BGM at a strong phrase or pre-drop build-up (trim dead 10-second musical intros) and anchor the Hook exit, Build-Up span, and Beat-Drop cuts directly to measured beats/drops rather than guessing fixed intervals.
- **Camera Audio Hygiene**: Mute noisy/windy B-roll camera audio (`has_audio: false`). Keep selective diegetic sound moments (e.g., engine rev, waves, applause, espresso pour) blended at `-14` to `-20 dB` with `100 ms` fades for tactile realism.
- **Outro Tail**: Fade BGM out cleanly over `800–1500 ms` on a natural bar ending.

---

## 6. Safe Zones & Typography (`9:16`)
- **Top Safe Margin**: Keep all titles **below `12%`** from top.
- **Bottom Safe Margin**: Keep captions **above `18%`** from bottom.
- **Right Safe Margin**: Keep right-aligned elements **left of the rightmost `14%`** (platform like/comment/share stack).
- **Palette, Motion & Reading Budget**: 1 neutral white (`#FFFFFFFF`) + at most 1 accent pulled from the footage's dominant color (`>= 28 px` on `1080x1920`, `>= 4.5:1` contrast). Scale titles from `0.92 → 1.0` (`ease_out` `250–350 ms` in, `ease_in` `200–300 ms` out) and hold post-entrance text for `(chars/4.5 + 1.0 s)` / `(words/3 + 1.0 s)`. Use word-by-word karaoke highlights **only** with real word timestamps (never divide sentence duration evenly) and keep line layout stationary.

---

## 7. Genre-Specific Anti-Patterns (Avoid)
- ❌ Putting a different flashy transition on every single 1-second cut (visual nausea).
- ❌ Cropping `2.35:1` cinematic footage `4.2x` into `9:16`, turning faces into blurry blobs.
- ❌ Letting titles overlap the beat-drop transition or get hidden behind the TikTok/Douyin caption overlay.
- ❌ Leaving raw windy mic audio underneath the music track.

---

## 8. Elastic Phase Skeleton & Event Checkpoints

Derive `[start, end) ms` timestamps from **the chosen music track's measured BPM, beat timestamps, and energy drops (`audio analyze`) plus curated Hero clip count**—never hardcode a drop at an arbitrary second:

| Phase / Slot & Cardinality | Shot Rhythm | Duration Driver | Framing, Audio & Effect Grammar |
|---|---|---|---|
| **Visual Hook** (`1` hero shot) | `1.5–2.5 s` | Opening musical bar + hook title reading hold (exits pre-cut) | Native `9:16` (`1.0x`) or `16:9` 3-Zone layout; sound on sec `0–1`; hard cut |
| **Build-Up** (`× K` rising shots) | `1.2–2.2 s` / shot | Exact musical span from hook end to the track's real Drop transient | Wide → Medium → CU progression; mute windy mic audio; selective `-14` to `-20 dB` tactile foley |
| **Beat-Drop Montage** (`× M` beat shots) | `0.6–1.4 s` / shot (`>= 0.45 s`) | Chorus/drop bar count & curated high-energy shots (drop lukewarm clips) | 1–2 signature `.yafx` transitions (`200–400 ms`) on structural drops; hard cuts `0–50 ms` early + `0.5x` high-FPS slow-mo accents (zero whole-frame beat-zoom spam) |
| **Resolve / Loop** (`1` settling shot) | `2.5–4.0 s` | Final chord decay + stationary CTA hold `(chars/4.5 + 1.0 s)` | Calm hero frame clear of `9:16` UI margins; `800–1500 ms` bar-aligned BGM fade or frame-0 loop |

**Representative Checkpoints (1 Overview Sheet + 1–3 Frames)**:
1. **Hook title & 3-Zone layout frame** — Top `12%` / right `14%` safe-zone clearance and balanced framing on wide clips.
2. **Zoomed / cropped montage shot (`scale > 1.0`)** — Main subject centered, sharp (`scale <= 1.8x`), and unobstructed by captions.
3. **Closing CTA / resolve frame** — Bottom `18%` UI clearance, `>= 4.5:1` caption contrast, and consistent color look.
