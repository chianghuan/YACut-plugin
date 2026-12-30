# 9:16 Vertical Reel / Montage (9:16 竖屏混剪)

For Douyin, TikTok, Instagram Reels, and YouTube Shorts highlight reels, music-driven montages, event recaps, and travel bursts where **instant visual hook and beat-synced cuts** drive completion.

## 1. Deliverable Spec
- **Canvas & FPS**: `9:16` (`1080x1920`); `30` or `60 fps` (match dominant source; prefer `30 fps` when mixing `24/30 fps`).
- **Duration & Loudness**: `12–60 s` resolving on a musical bar, driven by phrase landmarks & curated highlights. Target `-14 LUFS`, True Peak `<= -1.0 dBTP`.

## 2. Structure & Elastic Phase Skeleton
Derive `[start, end) ms` from measured **BPM, beat timestamps, and energy drops (`audio-inspect --beats`)** plus curated Hero clip count:

| Phase & Cardinality | Landmark / Shot Rhythm | Editorial Goal, Framing & Effect Grammar |
| :--- | :--- | :--- |
| **Visual Hook (开场爆点)** (`1` hero) | Opening bar · `1.5–2.5 s` | Most striking motion/reveal + 3–7 word hook title that **fades out before the drop**. Native `9:16` or 3-Zone; sound on sec `0–1`; hard cut. |
| **Build-Up (铺垫蓄力)** (`× K` rising) | Pre-drop riser · `1.2–2.2 s`/shot | Fit shot count squarely to the track's real pre-drop span; alternate Wide → Medium → CU. Mute windy mic; selective `-14` to `-20 dB` foley. |
| **Beat-Drop Montage (高潮卡点)** (`× M` cuts) | Chorus/Drop · `0.6–1.4 s`/shot (`>= 0.45 s` floor) | Cut **`0–50 ms` ahead** of primary beats/transients; match motion direction across cuts. `1–2` signature `.yafx` transitions (`200–400 ms`) on drops + high-FPS `0.5x` accents. |
| **Resolve / Loop / CTA (收尾)** (`1` shot) | Final bar/chord · `2.5–4.0 s` | Let final hero frame breathe clear of `9:16` UI chrome; optional stationary CTA or frame-0 loop; `800–1500 ms` bar-aligned BGM fade. |

## 3. 3-Zone Mixed-Aspect Framing (`scale <= 1.8x`)
- **Native `9:16`**: Full bleed (`scale: 1.0`). **`4:3` / `1:1`**: Moderate center-crop only if `scale <= 1.8x` and sharp.
- **`16:9` / `2.35:1` (Default = 3-Zone Framed Vertical Layout)**:
  - **Layer 0 (Opt. Backdrop)**: Dimmed copy (`opacity: 0.25–0.35`) replacing raw black bars.
  - **Layer 1 (Hero Shot)**: Full uncropped landscape clip centered (`scale: 1.0`, `x: 0.0`, `y: 0.0`).
  - **Upper Band (`12%–26%` from top)**: Crisp title / topic tag.
  - **Lower Band (`68%–82%` from top)**: Punchy captions / lyrics / beat labels above bottom platform UI.

## 4. Cut Grammar, Track Matte & Beat-Anchored Audio
- **Hard Cuts & Speed Ramps**: 80–90% clean hard cuts on musical transients. Use smooth `0.5x` slow-mo only on high-FPS (`60/120 fps`) action (avoid choppy `0.5x` on `24 fps`), or `1.5x–2.0x` on walking/establishing motion.
- **Restraint, Track Matte & Unified Look**: Cap signature `.yafx` transitions at `1–2` (`200–400 ms`: directional whip/wipe, exposure bloom, prism split, mask reveal) on drops/major switches—always clear opening titles first. Sync hard cuts or small local accents (caption highlight, badge pop) to beats—never pulse/zoom the whole canvas per drum hit. Reserve bold `1–3` word **Track Matte (`tracks[].matte`)** cutouts for at most the hook or beat-drop title, and apply **one unified adjustment layer** across rapid cuts.
- **Beat & Scene Pre-Scan**: Run `audio-inspect --beats` on BGM and `video-inspect --contact-sheet auto --by-scene` on multi-shot reels upfront; trim dead musical intros and anchor cuts to measured beats/drops. Mute windy B-roll (`has_audio: false`); keep selective tactile foley (engine rev, waves, espresso pour) at `-14` to `-20 dB` with `100 ms` fades; fade BGM out over `800–1500 ms` on a bar ending.

## 5. Safe Zones (`9:16`) & Anti-Patterns
- **Safe Zones & Type**: Enforce top `> 12%`, bottom `> 18%`, right `> 14%` (`reels-ads` bottom `> 35%` for paid ads). Use 1 neutral white (`#FFFFFFFF`) + at most 1 footage-derived accent; word-level karaoke only with real timestamps and stationary line layout.
- **Avoid**: Different flashy transitions on every 1 s cut; `4.2x` cropping `2.35:1` into `9:16` blurry blobs; titles overlapping beat-drop transitions or TikTok/Douyin UI chrome; raw windy mic audio under music.

## 6. Verification Checkpoints
1. **Hook title & 3-Zone layout**: `video-inspect --safe-area vertical-9x16` (or `reels-ads`) and balanced wide-clip framing.
2. **Zoomed montage shot (`scale > 1.0`)**: Centered subject, sharp (`scale <= 1.8x`), unobstructed by captions.
3. **Closing CTA / resolve**: Bottom safe-zone clearance, `>= 4.5:1` contrast, consistent adjustment-layer grade.
