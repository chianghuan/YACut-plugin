# Brand & Product Promo (品牌/产品宣传片)

For product launches, SaaS/hardware showcases, commercials, and hero brand films where **value proposition, visual polish, brand discipline, and a decisive CTA** drive conversion.

## 1. Deliverable Spec
- **Canvas & FPS**: `16:9` (`1920x1080` / `3840x2160`) for web/keynotes/YouTube; `9:16` (`1080x1920`, 3-Zone Framing for wide hero footage) for paid social ads. `24 fps` (cinematic film) or `30/60 fps` (UI/hardware demos).
- **Duration & Loudness**: Driven by pillar count (`1–3`) & placement (`15–30 s` ad, `45–90 s` overview, `90–180 s` launch). Target `-14 LUFS`, True Peak `<= -1.0 dBTP`.

## 2. Structure & Elastic Phase Skeleton (Problem → Solution → Proof → CTA)
Derive `[start, end) ms` from pillar count (`1–3`), complete product/UI actions, VO phrasing, and reading holds:

| Phase & Cardinality | Weight / Cadence | Editorial Goal, Visual & Audio Grammar |
| :--- | :--- | :--- |
| **1. Hook / Tension** (`1–2` shots) | `~2–4 s` · `1.5–3.5 s`/shot | Real-world tension, iconic silhouette, or bold 4-word headline (or Track Matte title)—never a 3–4 s silent spinning logo. Sound on sec `0–1`; beat-synced hard cut. |
| **2. Product Reveal** (`1–2` hero shots) | `~10%–18%` · `2.5–4.5 s` | Unobstructed hero reveal + product name & 1-sentence positioning. `-150 ms` swell SFX; BGM lifts cleanly. |
| **3. Benefit Pillars** (`× 1–3`, `1–3` shots) | `~50%–65%` · `2.0–4.5 s`/shot | Max **3 core pillars**; size each to full demo action + reading hold, escalating energy slightly. Consistent grid anchors; clear old copy before card morph/pillar switch; duck BGM `-24` to `-28 dB`. |
| **4. Social Proof** (`1–2` shots, opt.) | `~10%–15%` · `2.5–4.5 s` | Real user outcome, monospace/fixed-edge KPI (label simulated data *illustrative / 示意*), or wide lifestyle payoff. Cohesive `.yafx` bridge (`300–500 ms`). |
| **5. End Card & CTA** (`1` lockup) | Entrance + `>= 2.5–3.5 s` hold | Brand lockup + **single clear CTA** (URL/QR/handle) held stationary after entrance. 1 neutral + 1 exact brand accent; BGM resolves over `1000–1500 ms`. |

## 3. Brand Palette, Track Matte & Skia Vector Discipline
- **Hero & Palette**: Never obscure the product, UI screen, or spokesperson's face. Use 1 neutral (`#FFFFFFFF`/`#111111FF`) + **1 exact brand accent** (no off-brand neon), bold `3–6 word` headlines, and monospace/fixed-edge numerals for live KPIs/prices.
- **Selective Track Matte & Vector Accents**: Reserve **Track Matte (`tracks[].matte`)** for `1–2` hero beats (ultra-bold `1–3` word title revealing footage on Hook/Reveal, or rounded-card UI insets)—never matte thin body text. Use Skia/Lua vector callouts (`type: "graphic"`) sparingly for **1 crisp chart, spec callout, or accent rule** (`<= 2` simultaneous elements; subtle HDR bloom on dark hero frames only, zero PPT bullet walls).
- **Clean Exits**: Fade callouts before pillar switches; hand off short UI demos to a hero shot or KPI card instead of freezing the final frame.

## 4. Beat-Synced Cuts, Color, Sound & Anti-Patterns
- **Beat Anchoring & `.yafx`**: Run `audio-inspect --beats` on BGM upfront for **BPM, beat timestamps, and energy drops**; anchor reveals, pillar switches, and climax UI moments to measured beats/drops. Keep 1 unified `.yafx` family (`300–500 ms`: optical dissolve, directional shutter wipe aligned with product lines, or brand-tinted light-bloom).
- **Unified Grade**: Match exposure/WB + Log/HDR per clip, then apply **one unified adjustment layer** for the shared brand look.
- **VO, BGM & Micro-SFX**: Confident VO (`-14 LUFS`, breath margins/micro-fades). Duck BGM to **`-24` to `-28 dB`** under VO (`< 0.8 s` hysteresis), lifting to **`-14` to `-16 dB`** on reveals/end card; verify mix via `audio-inspect` (`--waveform` + `audio at`). Start low-pass swells **`~150 ms` ahead** of hero motion peaks; land soft UI ticks (`-18` to `-24 dB`) at **`+0–50 ms`** of state changes—no cheesy explosions or cartoon boings.
- **Avoid**: 4 s silent logo opens; 7 bullets/paragraph copy on a 3 s shot; flashing CTA `< 1 s`; heavy glow/outlines/flashy transitions over clean product photography.

## 5. Verification Checkpoints
1. **Hook & hero reveal**: Exact brand palette, unobstructed silhouette (`scale <= 1.8x`), clean Log/HDR roll-off.
2. **Densest feature / KPI callout**: Fixed-edge numeral alignment, grid consistency, zero overlap with product/UI focal area.
3. **Stationary end card & CTA**: `>= 4.5:1` contrast, safe zones (`video-inspect --safe-area`), post-entrance settle (`--onion` for animated lockups).
