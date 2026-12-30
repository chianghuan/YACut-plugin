# Industry Template: Brand & Product Promo (品牌/产品宣传片)

Best for product launches, SaaS/app demos, hardware showcases, commercials, and hero brand films where **clear value proposition, visual polish, brand consistency, and a decisive CTA** drive conversion.

---

## 1. Deliverable Spec
- **Aspect Ratio**: `16:9` (`1920x1080` / `3840x2160`) for web hero / launch keynotes / YouTube; `9:16` (`1080x1920`) for paid social ads (use 3-Zone Framing if adapting horizontal hero footage to vertical).
- **FPS**: `24 fps` (cinematic brand film) or `30 / 60 fps` (crisp UI/software & hardware product demos).
- **Typical Duration**: Derived from pillar count (`1–3`), demo depth & placement (`15–30 s` social ad, `45–90 s` product overview, or `90–180 s` launch film—never cram complex demos into an arbitrary preset timestamp).
- **Loudness Target**: `-14 LUFS` (web/social), True Peak `<= -1.0 dBTP`.

---

## 2. Structure & Pacing Breakdown (Problem → Solution → Proof → CTA)

| Section | Structural Weight | Editorial Goal & Execution |
| :--- | :--- | :--- |
| **1. Hook / Tension (开篇悬念)** | Opening `1–2` beats (`~2–4 s` grab) | Open on the real-world tension, an iconic product silhouette, or a bold 1-line benefit statement—**never** waste the first 3 seconds on a slow spinning company logo. |
| **2. Product Reveal (核心亮相)** | `~10% – 18%` (`1–2` hero shots) | Introduce the product/brand cleanly with an unobstructed hero reveal and crisp product name + one-sentence positioning. |
| **3. Feature / Benefit Arc (卖点递进)** | `~50% – 65%` (`× 1–3` core pillars) | Present **at most 3 core pillars** (more than 3 blurs retention). Scale each pillar's length to complete product/UI action + callout reading hold (`words/3 + 1.0 s`), escalating energy slightly across pillars. |
| **4. Social Proof / Impact (信任背书)** | `~10% – 15%` *(optional)* | Quick proof beat (real user result, key metric with monospace or fixed-edge digits, or wide lifestyle payoff shot). |
| **5. Hero End Card & CTA (收尾转化)** | Final resolving bars (`>= 2.5–3.5 s` stationary hold) | Clean brand lockup + **single clear CTA** (e.g., URL, QR/handle, or "Try Free Today"), held steady *after* entrance so viewers can read and act. |

---

## 3. Framing, Typography & Brand Discipline
- **Hero Subject Protection**: Never obscure the product, UI screen, or spokesperson's face with callout badges or subtitles. Place text in negative space or structured safe bands.
- **Strict Brand Palette, Grid & Tabular Metrics**:
  - **1 primary neutral** (`#FFFFFFFF` on dark or `#111111FF` on light) + **1 exact brand accent color** (never invent unrelated neon accents), keeping `>= 4.5:1` contrast and `2–3` consistent X-axis alignment anchors across scenes.
  - Consistent font weight hierarchy: bold short headline (`3–6 words max`) + lighter sub-label only when strictly needed. Use a **monospace font or fixed left/right edge anchor** on animated KPI counters, pricing, and benchmarks so digits never jiggle horizontally.
- **UI / Screen-Recording Clarity & Honest Evidence**:
  - Avoid zooming past `1.8x` on 1080p UI captures; use high-res sources or framed callouts. If a UI demo clip is shorter than the voiceover beat, hand off cleanly to a hero product shot or metric card rather than freezing its final frame. Label any simulated UI or non-live numbers explicitly as *illustrative / 示意*.
- **Track Matte Cutouts & Restrained Vector Accents**:
  - Use **Track Matte (`tracks[].matte`)** selectively on `1–2` hero moments (e.g., an ultra-bold `1–3` word display title cutout revealing product footage on the Hook/Reveal, or clean rounded-card video framing for UI insets). Keep matte letterforms heavy over high-contrast footage—never matte thin body text.
  - Use procedural vector graphics (`type: "graphic"`) sparingly for **1 crisp metric chart, spec callout, or clean brand-accent rule** (at most `1–2` simultaneous elements; subtle HDR bloom only on dark hero frames, never neon haze or PPT bullet walls).
- **Motion Polish, Scale Restraint & Reading Hold**:
  - Scale cards and headlines from **`0.92–0.96 → 1.0`** (never from `0.0`), stagger grouped items by `60–100 ms`, and clear outgoing copy *before* morphing/scaling cards (`ease_out` `250–400 ms` entrance, `ease_in` `200–300 ms` exit)—never stack new copy over dimmed old text or shrink body copy into unreadable dots.
  - Hold every claim/metric *after* entrance settles for at least `(words/3 + 1.0 s)` / `(chars/4.5 + 1.0 s)`, and fade feature callouts out **before** cutting or transitioning to the next pillar so graphics never collide.

---

## 4. Cut Grammar & Transitions
- **Precision Hard Cuts & Beat-Anchored Reveals**: Analyze the BGM track upfront for **BPM, beat timestamps, and energy drops**, then anchor product reveals, pillar switches, and climax UI interactions cleanly to measured musical downbeats and drops rather than guessing intervals.
- **Brand-Cohesive `.yafx` Transitions**: Select or dynamically author a `.yafx` transition (`300–500 ms`) motivated by the brand's visual language—such as a smooth optical dissolve (`cross_dissolve.yafx`), a clean geometric/directional shutter wipe aligned with product lines, or a subtle light-bloom reveal tinted with the brand palette. Keep a unified transition style across the promo rather than mixing 4 unrelated transition families.
- **Color Consistency**: Normalize shot-to-shot exposure and white balance per clip (with proper Log/HDR conversion), then apply **one unified adjustment layer** for the shared brand look/grade rather than duplicating filter stacks on every clip.

---

## 5. Audio & Sound Design
- **Voiceover + Music Balance**:
  - Crisp, confident voiceover (`-14 LUFS` target) with clean `40–80 ms` breath spacing and `20 ms` micro-fades.
  - Modern, cohesive BGM ducked cleanly to **`-24` to `-28 dB`** under voiceover (bridging pauses `< 0.8 s` without pumping), lifting to **`-14` to `-16 dB`** during visual reveals and the final end card. Verify draft-level audio mix balance (VO vs. BGM headroom, LRA, and zero unintended mid-timeline silent gaps) before delivery.
- **Tactile Micro-SFX**: Subtle, high-taste sound design at `-18` to `-24 dB`—start gentle low-pass swells/whooshes **`~150 ms` ahead** of hero motion peaks, and land soft UI clicks/ticks at **`+0–50 ms`** of button/state changes. Never use loud, cheesy stock-explosion or cartoon boing effects.

---

## 6. Genre-Specific Anti-Patterns (Avoid)
- ❌ Opening with a 4-second silent logo animation (viewers swipe away before the product appears).
- ❌ Cramming 7 bullet points or paragraph-length sentences onto a 3-second shot.
- ❌ Flashing the final CTA / URL for only `0.8 s` so nobody can read it.
- ❌ Stacking glow filters, heavy outlines, and flashy `.yafx` transitions over clean product photography.

---

## 7. Elastic Phase Skeleton & Event Checkpoints

Derive `[start, end) ms` timestamps from **selected pillar count (`1–3`), complete product/UI action beats, VO phrasing, and reading-time formulas**—never force a 60 s launch film into a 29 s toy table:

| Phase / Slot & Cardinality | Shot Cadence | Duration Driver | Brand Visual, Audio & Transition Grammar |
|---|---|---|---|
| **1. Hook / Tension** (`1–2` shots) | `1.5–3.5 s` | Opening tension beat or silhouette reveal + headline reading time | 4-word bold headline (`scale 0.92→1.0`); sound on sec `0–1`; clean hard cut on beat |
| **2. Product Reveal** (`1–2` hero shots) | `2.5–4.5 s` | Full physical/UI reveal + 1-line positioning hold `(words/3 + 1.0 s)` | Unobstructed hero framing; `-150 ms` low-pass swell SFX into reveal; BGM lifts cleanly |
| **3. Benefit Pillars** (`× 1–3` pillars, `1–3` shots each) | `2.0–4.5 s` / shot | Complete live demo interaction + negative-space callout hold | Reuse `2–3` X-axis grid anchors; clear outgoing copy *before* card morph; duck BGM `-24` to `-28 dB` (`< 0.8 s` hysteresis) |
| **4. Proof / Payoff** (`1–2` shots, optional) | `2.5–4.5 s` | Customer outcome or fixed-edge/monospace KPI counter settle + reading hold | Label simulated metrics *illustrative / 示意*; brand-cohesive `.yafx` bridge (`300–500 ms`) if declared |
| **5. End Card & CTA** (`1` lockup) | Entrance + `>= 2.5–3.5 s` steady | Lockup settle + full stationary CTA reading budget + BGM phrase end | 1 neutral + 1 exact brand accent; BGM resolves smoothly over `1000–1500 ms` |

**Representative Checkpoints (1 Overview Sheet + 1–3 Frames)**:
1. **Hook & hero product reveal frame** — Brand palette accuracy, unobstructed product silhouette (`scale <= 1.8x`), and clean highlight/Log roll-off.
2. **Densest feature / KPI callout frame** — Fixed-edge numeral alignment, `2–3` grid-anchor consistency, and zero overlap with product/UI focal area.
3. **Stationary end-card & CTA frame** — `>= 4.5:1` contrast, safe-zone clearance, and verified post-entrance reading hold.
