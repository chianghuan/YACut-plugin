# Industry Template: Brand & Product Promo (品牌/产品宣传片)

Best for product launches, SaaS/app demos, hardware showcases, commercials, and hero brand films where **clear value proposition, visual polish, brand consistency, and a decisive CTA** drive conversion.

> Inherits Tier-1 guardrails from [aesthetic-guardrails.md](../aesthetic-guardrails.md) (`scale <= 1.8x`, 3-Zone framing, `>= 4.5:1` contrast, `scale 0.92→1.0` stagger, reading holds, safe zones, zero fabrication) and [pacing-and-storyboard.md](../pacing-and-storyboard.md) (speech breath margins & splice micro-fades).

---

## 1. Deliverable Spec
- **Aspect Ratio**: `16:9` (`1920x1080` / `3840x2160`) for web/keynotes/YouTube; `9:16` (`1080x1920`) for paid social ads (3-Zone Framing if adapting horizontal hero footage).
- **FPS**: `24 fps` (cinematic brand film) or `30 / 60 fps` (crisp UI/software & hardware demos).
- **Duration & Loudness**: Derived from pillar count (`1–3`) & placement (`15–30 s` social ad, `45–90 s` overview, `90–180 s` launch film). Target `-14 LUFS`, True Peak `<= -1.0 dBTP`.

---

## 2. Structure & Pacing Breakdown (Problem → Solution → Proof → CTA)

| Section | Structural Weight | Editorial Goal & Execution |
| :--- | :--- | :--- |
| **1. Hook / Tension (开篇悬念)** | Opening `1–2` beats (`~2–4 s`) | Open on real-world tension, iconic product silhouette, or bold 1-line benefit—**never** waste 3 s on a slow spinning logo. |
| **2. Product Reveal (核心亮相)** | `~10%–18%` (`1–2` hero shots) | Unobstructed hero reveal + crisp product name & one-sentence positioning. |
| **3. Feature / Benefit Arc (卖点递进)** | `~50%–65%` (`× 1–3` pillars) | Cap at **3 core pillars**; size each to complete product/UI action + reading hold, escalating energy slightly across pillars. |
| **4. Social Proof / Impact (信任背书)** | `~10%–15%` *(optional)* | Real user result, monospace/fixed-edge KPI metric, or wide lifestyle payoff. |
| **5. Hero End Card & CTA (收尾转化)** | Final bars (`>= 2.5–3.5 s` hold) | Brand lockup + **single clear CTA** (URL / QR / handle) held stationary after entrance. |

---

## 3. Framing, Typography & Brand Discipline
- **Hero Subject & Exact Brand Palette**: Never obscure the product, UI screen, or spokesperson's face. Use **1 primary neutral** (`#FFFFFFFF` / `#111111FF`) + **1 exact brand accent** (never unrelated neon), short bold headlines (`3–6 words max`), and monospace/fixed-edge alignment for animated KPIs/prices. Label simulated UI or non-live metrics *illustrative / 示意*.
- **Track Matte Cutouts & Restrained Vector Accents**:
  - Use **Track Matte (`tracks[].matte`)** selectively on `1–2` hero moments (ultra-bold `1–3` word display title revealing product footage on Hook/Reveal, or rounded-card framing for UI insets)—never matte thin body text.
  - Use procedural vector graphics (`type: "graphic"`) sparingly for **1 crisp metric chart, spec callout, or brand-accent rule** (`<= 2` simultaneous elements; subtle HDR bloom only on dark hero frames, never PPT bullet walls).
- **Clean Hand-Offs & Exits**: Clear outgoing copy *before* morphing cards, fade feature callouts out *before* pillar transitions, and hand off short UI demos to a hero shot or metric card rather than freezing the final frame.

---

## 4. Cut Grammar & Transitions
- **Beat-Anchored Reveals**: Run **`audio-inspect` (`--beats`)** on the BGM track upfront for **BPM, beat timestamps, and energy drops**, then anchor product reveals, pillar switches, and climax UI interactions to measured downbeats/drops rather than guessed intervals.
- **Brand-Cohesive `.yafx` Transitions**: Keep 1 unified `.yafx` family (`300–500 ms`—optical dissolve, geometric/directional shutter wipe aligned with product lines, or brand-tinted light-bloom) instead of mixing unrelated transitions.
- **Unified Color Look**: Normalize shot exposure/WB and Log/HDR per clip, then apply **one unified adjustment layer** for the shared brand grade.

---

## 5. Audio & Sound Design
- **Voiceover + Music Balance**: Confident VO (`-14 LUFS`, standard breath margins/micro-fades). Duck BGM cleanly to **`-24` to `-28 dB`** under VO (`< 0.8 s` pause hysteresis), lifting to **`-14` to `-16 dB`** on reveals and end card. Verify draft mix via **`audio-inspect` (`--waveform` + `audio at`)** (VO/BGM headroom, LRA, zero unintended silent gaps).
- **Tactile Micro-SFX (`-18` to `-24 dB`)**: Start low-pass swells/whooshes **`~150 ms` ahead** of hero motion peaks; land soft UI clicks/ticks at **`+0–50 ms`** of state changes—no cheesy explosions or cartoon boings.

---

## 6. Genre-Specific Anti-Patterns (Avoid)
- ❌ Opening with a 4-second silent logo animation.
- ❌ Cramming 7 bullets or paragraph copy onto a 3-second shot.
- ❌ Flashing the final CTA / URL for `< 1 s` so nobody can read it.
- ❌ Stacking glow filters, heavy outlines, and flashy transitions over clean product photography.

---

## 7. Elastic Phase Skeleton & Event Checkpoints

Derive `[start, end) ms` from **pillar count (`1–3`), complete product/UI actions, VO phrasing, and reading holds**:

| Phase / Slot & Cardinality | Shot Cadence | Duration Driver | Brand Visual, Audio & Transition Grammar |
|---|---|---|---|
| **1. Hook / Tension** (`1–2` shots) | `1.5–3.5 s` | Opening tension/silhouette + headline reading time | 4-word bold headline (or Track Matte title); sound on sec `0–1`; hard cut on beat |
| **2. Product Reveal** (`1–2` hero shots) | `2.5–4.5 s` | Full physical/UI reveal + 1-line positioning hold | Unobstructed hero framing; `-150 ms` swell SFX; BGM lifts cleanly |
| **3. Benefit Pillars** (`× 1–3`, `1–3` shots each) | `2.0–4.5 s`/shot | Complete demo action + negative-space callout hold | Consistent grid anchors; clear old copy before card morph; duck BGM `-24` to `-28 dB` |
| **4. Proof / Payoff** (`1–2` shots, optional) | `2.5–4.5 s` | Outcome or fixed-edge KPI settle + reading hold | Mark simulated metrics *illustrative / 示意*; cohesive `.yafx` bridge (`300–500 ms`) |
| **5. End Card & CTA** (`1` lockup) | Entrance + `>= 2.5–3.5 s` | Lockup settle + stationary CTA hold + BGM phrase end | 1 neutral + 1 exact brand accent; BGM resolves over `1000–1500 ms` |

**Representative Checkpoints (1 Overview Sheet + 1–3 Frames)**:
1. **Hook & hero product reveal** — Brand palette accuracy, unobstructed silhouette (`scale <= 1.8x`), clean Log/HDR roll-off.
2. **Densest feature / KPI callout** — Fixed-edge numeral alignment, grid consistency, zero overlap with product/UI focal area.
3. **Stationary end-card & CTA** — `>= 4.5:1` contrast, safe-zone clearance (`video-inspect --safe-area`), and post-entrance settle/reading hold (`--onion` for animated lockups).
