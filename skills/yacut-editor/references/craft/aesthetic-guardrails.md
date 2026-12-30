# Aesthetic Guardrails & Visual Quality Rules (Anti-AI-Slop)

Technical validity (passing `validate`, zero black frames) is **necessary but never sufficient**. Apply these rules during **Edit Script planning** and enforce them as **hard veto gates** during visual inspection.

---

## 1. Aspect-Ratio Integrity & Resolution Clarity

Enforce a **Hard Scale Ceiling (`scale <= 1.8`)** in **both** directions—never `3x–4x` crop 720p/1080p footage (destroys sharpness, amplifies compression, slices faces/action).

### A. Landscape (`16:9` / `2.35:1`) → `9:16` Vertical Canvas
1. **Keep native `16:9`** if `9:16` was not strictly required.
2. **3-Zone Framed Vertical Layout (default when `9:16` is required)**:
   - **Middle Zone (Main Shot)**: Full landscape shot uncropped (`scale: 1.0`, `x: 0.0`, `y: 0.0`).
   - **Upper Zone (Hook / Title)**: Clean band below top `12%` safe margin.
   - **Lower Zone (Subtitles)**: Below main shot, strictly above bottom `16%` platform UI.
   - **Atmospheric Backdrop**: Dark, low-opacity (`opacity: 0.25–0.35`) or softly scaled/blurred copy on `layer: 0` behind crisp main shot (`layer: 1`)—never empty black bars.
3. **Moderate Center-Crop**: Only when `scale <= 1.8`, source resolution is high enough (e.g., 4K → 1080p), and the subject stays centered and sharp throughout.

### B. Stray Vertical (`9:16`) → `16:9` Horizontal Canvas
Never zoom `9:16` footage `~3.16x` to fill `16:9`:
1. **Fast Montages / Cold Opens**: Exclude stray vertical clips when `16:9` B-roll suffices.
2. **Essential Story / Dialogue Clips**: Present via **Side-by-Side Diptych / Triptych** (2–3 related `9:16` clips) or **Centered Pillar Shot** (`scale: 1.0`) over a dimmed backdrop (`opacity: 0.25–0.35`)—never raw black pillarboxes.

### C. Screen-Recording & Text-Dense Footage
Lock canvas `>= 1080p` upfront (no mid-pipeline downscale/upscale). Highlight small UI with callout frames or native crops (`scale <= 1.8`) and crisp text-preserving export quality.

---

## 2. Editorial Restraint (Anti-AI-Slop)

- **Default to Hard Cuts**: Rely on rhythm, shot selection, and audio continuity—not transitions on every splice.
- **Programmable Transitions & Bare-Directory Effects**: Select project packages or author plaintext bare directories on demand—keep **1–2 consistent transition families** per edit:
  - **Temporal / Soft (`350–700 ms`)**: optical/S-curve dissolves, luma/exposure fades, bokeh/light-leak bridges.
  - **Directional / Motion (`180–450 ms`)**: motion-aligned wipes, whip-pan slides, shutter/iris reveals.
  - **Genre-Signature (`250–600 ms`)**: bespoke procedural ink/burn/prism/glitch or brand-accent wipes.
- **Vector Callouts, Charts & Motion Graphics (`type: "graphic"`)** *(for grids, 1080p type scale, spring presets, hairline chart growth, and anti-jitter counters, load [motion-and-chart-design.md](motion-and-chart-design.md))*:
  - **Clarify, Never Decorate**: Use only to point at a concrete UI target, mechanism, or real numbers—zero decorative icons or PPT slide walls.
  - **Cap & Restraint**: Max **1–2 simultaneous elements** (`1` pointer/frame + `1` label) inside safe margins, adhering to 1 neutral + 1 accent (`>= 4.5:1`), full reading hold (`words/3 + 1.0 s`), and subtle HDR edge lift only (never muddy neon wash).
- **Track Matte Cutouts (`tracks[].matte`)**: Reserve for **1–2 structural beats** (hook, chapter card, hero inset). Typography mattes require **ultra-bold, short `1–3` words** over high-contrast footage against a clean solid/dark backdrop—never thin fonts or busy low-contrast frames.
- **One Focal Effect & No Whole-Frame Beat Spam**: Never stack loud filters/strokes/glows/stickers together. Never pulse/zoom/shake/flash the *entire frame* on every beat—sync **small local elements** (word highlight, stroke, badge) and save full-frame switches for structural cuts. Never add fake playback progress bars or `Scene 02` debug labels unless requested.
- **Motion Physics, Stagger & Anti-Freeze**:
  - Scale cards/badges/titles **`0.90–0.96 → 1.0`** + `opacity 0 → 1` (**never** from `0.0`); tilt/rotation **`<= ±6°`**.
  - Stagger grouped items **`60–120 ms`** (words `40–60 ms`); animate `transform`/`opacity` only (**never** keyframe `font_size` per frame). Keep subtle `6–12 s` ambient drift/push-in during `1.5–3.0 s` holds.
- **Title & Container Timing**: Overlay chapter titles on live establishing shots (no dead black slates unless cinema/doc act break). Exit old text completely before resizing cards or bringing in new labels. Fade opening titles out **before** major transitions; `ease_out` in, `ease_in` out.

---

## 3. Typography, Color & Safe-Zone Discipline

- **Palette & Legibility**: **1 neutral** (`#FFFFFFFF` / `#F7F5F0FF`) + **<= 1 restrained accent** (no rainbow highlights). Minimum **`>= 28 px`** on `1080p`, **`>= 4.5:1`** contrast, **`2–3`** consistent X-axis grid anchors (left-align multi-line copy; center short standalone titles). Prefer font-weight hierarchy, dark pills (`#00000099`–`#000000BB`), soft shadows, or thin `2–3 px` strokes.
- **Reading Hold, Counters & Karaoke**:
  - Hold text stationary after entrance for **`(words / 3) + 1.0 s`** (EN) or **`(chars / 4.5) + 1.0 s`** (ZH).
  - Use **monospace or fixed left/right anchor** on live numbers/KPIs/timers so digits never jiggle.
  - Never fabricate karaoke timings by evenly dividing sentence duration; highlight active words via color/opacity/pill without font-weight/size reflow.
- **Protect Faces & Platform Safe Zones**: Never cover faces, eyes, or primary action.
  - **`9:16` Vertical**: Top **`> 12%`**, bottom **`> 16%–20%`**, right **`> 12%–15%`**.
  - **`16:9` Horizontal**: Outer **`5%–8%`** title-safe margin; subtitles in lower `10%–18%` band.
- **Subtitle Line Budget**: **1–2 balanced lines** (`16:9`: ~12–16 ZH / 35–42 EN chars/line; `9:16`: ~10–14 ZH / 22–28 EN chars/line).

---

## 4. Color & Exposure Continuity

- **Convert Log / HDR**: Never leave S-Log3, C-Log, Apple Log, HLG, or PQ unconverted/washed out on SDR Rec.709.
- **Adjacent-Shot Consistency**: Match jarring exposure/white-balance jumps or bridge via B-roll / scene change.
- **Unified Adjustment Layers**: Place **one adjustment layer** over consecutive shots for shared grades/vignettes; reserve per-clip filters for shot-specific normalization underneath.

---

## 5. Honest Pushback & Narrative Anti-Fabrication

Call out real conflicts **before** authoring `draft.json` and never fabricate facts:
- **Zero Fabrication & No Clichés**: Never invent unrecorded emotions, plot, or stats; preserve exact proper nouns; avoid "see-say" narration (except literal tutorials) and clichés (*"家人们谁懂啊"*, *"原来快乐如此简单"*). Silent side notes (`<= 15` chars/words) state observable facts only; mark placeholder UI/numbers *illustrative / 示意*.
- **Flag Conflicts Upfront**: Aspect conflicts (`16:9`/`2.35:1` → `9:16` → explain 3-Zone vs blurry `4x` crop), drastic visual-tone clashes, mismatched external subtitles, or short/low-res/no-handle media (never silently freeze last frames for seconds).

---

## 6. Composition & Subject-Readability Veto Checklist

Inspect **1 overview contact sheet** (global exposure/color/black-frame scan only—never judge text legibility from grids) **+ `1–3` full-resolution representative frames** (hook title, densest 2-line caption/callout, mixed-aspect framing, grade) paired with draft audio mix checks. On each full-res frame, **explicitly report the vertical zone (`%`) of primary subject/face/UI vs. overlays**. **FAIL** if **any** holds:

- [ ] Subject or UI text is cropped off, halved, or blurred by `scale > 1.8`.
- [ ] Title/subtitle overlaps a face/active UI, clips edges, enters `9:16` platform UI zones, fails `>= 4.5:1` contrast, exits before `(words/3 + 1.0 s)` / `(chars/4.5 + 1.0 s)`, or jitters (`font_size` keyframes / unanchored counters).
- [ ] Effects look muddy, fight text, stack `> 2` simultaneous vector callouts, use thin-font Track Mattes, pulse the whole frame on every beat, or add fake player chrome.
- [ ] Color/exposure is washed out (unconverted Log/HDR) or harshly mismatched across adjacent shots.
- [ ] Accidental framing: raw black pillarboxes/letterboxes, misaligned overlays, dead black title slates, or 1-char orphan subtitle wraps.
- [ ] Dialogue is clipped mid-word/mid-sentence or drowned by un-ducked BGM.

**Never mark visual inspection as passed merely because "pixels are not black."**
