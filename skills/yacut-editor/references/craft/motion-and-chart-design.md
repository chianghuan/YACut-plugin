# Motion Graphic, Chart & Info-Card Design Reference

Load this guide **only when designing procedural vector graphics, animated charts, data counters, callouts, or standalone motion-graphic cards** (`type: "graphic"`). Global aspect-ratio (`scale <= 1.8x`), contrast (`>= 4.5:1`), and safe-zone invariants from [aesthetic-guardrails.md](aesthetic-guardrails.md) still apply.

---

## 1. Frame Grid, Alignment & Vertical Rhythm
- **Lock 2–3 X-Grid Anchors**: Pick `2–3` consistent horizontal anchors across the film (e.g., left margin `8%–10%`, center `50%`, secondary column `60%`) and reuse them—avoid floating cards at arbitrary coordinates.
- **Alignment & Whitespace**: **Left-align** multi-line explanations and data lists; center only short titles (`1–5` words). Treat whitespace as intentional hierarchy—a single focused graphic per frame reads better than a crowded dashboard.
- **Vertical Rhythm**: Set line height to **`1.20–1.35 × font_size`**; set gaps between distinct text/card groups to **`2×`** the intra-group line gap. Cap any single info card at **`<= 3` lines** (`<= 8` Latin words or `<= 14` Chinese chars per line).

---

## 2. 1080p Typography Scale Ladder
Use one primary font family (at most two: one display face for hero titles, one clean sans/mono for body and numbers). Never drop below `28 px` on `1080p` (or `1080`-wide `9:16`):

| Role | `1080p` Size (`px`) | Weight | Tracking / Notes |
| :--- | :---: | :---: | :--- |
| **Hero / Display Stat** | `140–200` | `700–800` | Slight negative tracking (`-1` to `-3`) for tight lockup |
| **Section Title** | `96–120` | `600–800` | Slight negative tracking; 1–2 lines max |
| **Subtitle / Callout Header** | `44–56` | `500–700` | Neutral tracking; lead-in below title |
| **Body / Card Label** | `44–60` | `400–500` | Left-aligned; measure width via `text.measure` / `text.break_lines` |
| **Caption / Axis / Small Tag** | `28–34` | `400–600` | Slight positive tracking (`+2` to `+6`) for uppercase/small labels |

---

## 3. Motion Physics, Easing Roles & Spring Presets
Assign easing by **physical intent** rather than reusing one curve everywhere:

| Motion Intent | Curve / Timing | Restraint Bound |
| :--- | :--- | :--- |
| **Entrances, Slides & Counters** | `ease_out` (`0.3–0.6 s`) or Spring | Short travel **`40–120 px`** + opacity `0 → 1` (scale from `0.90–0.96`, never `0.0`) |
| **Exits** | `ease_in` (`0.2–0.3 s`, faster than entrance) | Short retreat or pure opacity fade |
| **Camera Moves, Morphs & Growing Bars** | `ease_in_out` | Smooth acceleration and settle |
| **Ambient / Background Loops** | Sinusoidal / slow drift (`6–12 s` cycle) | Very small amplitude so foreground stays calm |

- **Three Tuned Spring Presets** *(leave spring end-time open so motion settles naturally without abrupt clipping)*:
  - **Snappy UI** (`mass: 1.0, stiffness: 300, damping: 26`): crisp badges, callout pills, buttons (minimal overshoot).
  - **Soft / Friendly** (`mass: 1.0, stiffness: 150, damping: 18`): titles, info cards, hero reveals (smooth settle).
  - **Bouncy Emphasis** (`mass: 1.0, stiffness: 220, damping: 12`): playful accent—use rarely, never on body text.
- **Anti-Freeze Hold & Focal Discipline**: After a card enters, hold **`1–3 s`** for reading (`words/3 + 1.0 s` / `chars/4.5 + 1.0 s`) while keeping a subtle secondary ambient motion (gentle glow pulse or slow background drift) so the frame never feels frozen. Keep rotation within **`±6°`**, stagger sibling items by **`60–120 ms`** (`20–40 ms` for word/letter cascades), and animate only transform/opacity (never per-frame `font_size`).

---

## 4. Charts, Progress Bars & Animated Counters
- **Hairline Growth Floor (`0.5 px`, Never `0`)**: Start growing chart bars, underlines, and indicator strokes from **`0.5 px`** (not `0`) with `ease_in_out` so SVG/vector geometry never drops or flickers on the first frame.
- **Jitter-Free Animated Counters**: Roll numeric KPIs (`0 → 12,480`) with `ease_out` over **`1.2–1.8 s`**, format with thousands separators, and use a **monospace / tabular-figure font with a fixed right-aligned anchor** so digit width changes (`99 → 100`) never shift the line horizontally.
- **One Takeaway Per Chart**: Highlight at most `1` hero series/bar with the accent color; render axes, gridlines, and secondary series in muted neutral tints.

---

## 5. Camera Motion vs. Independent Object Depth
- When recreating or choreographing multi-card motion, separate **whole-frame camera movement** from **independent object motion**: a flat 2D transform/skew on one merged layer cannot fake cards separating across depth planes—assign independent clip transforms or a perspective shader pass per depth layer.
