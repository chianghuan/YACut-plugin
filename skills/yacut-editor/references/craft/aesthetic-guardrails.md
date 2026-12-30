# Aesthetic Guardrails & Visual Quality Rules (Anti-AI-Slop)

Technical validity (passing schema validation, zero black frames) is **necessary but never sufficient**. Apply these editorial and compositional guardrails during **Edit Script planning** and enforce them as **hard veto gates** during visual inspection before export.

---

## 1. Aspect-Ratio Integrity & Resolution Clarity (Never Blindly Over-Scale)

When source footage orientation conflicts with the target canvas, enforce a **Hard Scale Ceiling (`scale <= 1.8`)** in **both** directions—never apply `3x–4x` crops on 720p/1080p footage, which destroys sharpness, amplifies compression artifacts, and slices off faces or primary action.

### A. Landscape Footage (`16:9` / `2.35:1`) into a `9:16` Vertical Canvas
1. **Match native aspect if allowed**: If the user did not strictly require `9:16`, recommend keeping the source's native `16:9` canvas.
2. **3-Zone Framed Vertical Layout (default when `9:16` is required for wide footage)**:
   - **Middle Zone (Main Shot)**: Place the full landscape shot **uncropped** in the center band (`scale: 1.0`, `x: 0.0`, `y: 0.0` — fitting width cleanly to the canvas without cutting off the subject).
   - **Upper Zone (Hook / Title)**: Use the clean space above the main shot (below the top 12% safe margin) for the title or chapter hook.
   - **Lower Zone (Subtitles / Captions)**: Place captions below the main shot and strictly above the bottom ~16% platform UI chrome.
   - **Optional Atmospheric Backdrop**: Place a dark, low-opacity (`opacity: 0.25–0.35`) or softly scaled/blurred background copy on a lower layer (`layer: 0`) behind the crisp main shot (`layer: 1`) so the vertical frame feels intentional rather than empty black bars.
3. **Moderate Center-Crop (only when safe)**: Only crop-to-fill when the required `scale <= 1.8`, source resolution is high enough (e.g., 4K into 1080p), and visual inspection confirms the main subject stays centered, sharp, and fully readable throughout the shot.

### B. Stray Vertical Clips (`9:16`) Mixed into a `16:9` Horizontal Canvas
Unscripted phone folders often mix a few `9:16` vertical clips into a primarily `16:9` project. **Never** zoom `9:16` footage `~3.16x` to fill `16:9`:
1. **Fast Montages & Cold-Open Teasers**: When `16:9` B-roll is sufficient, **exclude stray vertical clips** from rapid landscape montages so frame geometry never flickers unpredictably.
2. **Essential Story or Dialogue Clips**: When a `9:16` clip carries irreplaceable speech or narrative action, present it intentionally via:
   - **Side-by-Side Diptych / Triptych**: Pair 2–3 thematically related `9:16` clips cleanly across the `16:9` frame; **or**
   - **Centered Pillar Shot over Dimmed Atmospheric Backdrop**: Keep the vertical hero shot uncropped (`scale: 1.0`) over a dark, low-opacity (`opacity: 0.25–0.35`) backdrop layer—never leave raw, accidental black pillarboxes.

### C. Screen-Recording & Text-Dense Footage Sharpness
- Lock target canvas resolution upfront (`>= 1080p`; never mid-pipeline downscale/upscale). Dense UI, terminal, and slide text turns illegible under aggressive zoom or low bitrates—highlight small controls with clean callout frames or high-res native crops (`scale <= 1.8`) and export with crisp text-preserving quality settings.

---

## 2. Editorial Restraint (Anti-AI-Slop)

- **Default to clean Hard Cuts**: Most strong edits rely on rhythm, shot selection, and audio continuity—not random transitions on every splice.
- **Programmable `.yafx` Transitions & Bare-Directory Effects (Select Existing or Author Custom On-Demand)**:
  - Transitions and custom visual effects are **not** a closed enum of hardcoded presets—every `.yafx` package (including optical/smooth dissolves like `cross_dissolve.yafx`) can be selected from existing packages **or authored on demand as a bare directory** (no external compiler needed) to match the cut's visual physics, motion direction, lighting, or brand aesthetic:
    - **Temporal & Emotional Soft Blends (`350–700 ms`)**: Optical/S-curve dissolves, luma/exposure fades, soft defocus/bokeh dissolves, or warm film-flash / light-leak bridges for passage of time and mood shifts.
    - **Directional & Spatial Motion Bridges (`180–450 ms`)**: Directional/masked wipes aligned with camera pan or subject motion, whip-pan / motion-blur slides, or geometric shutter/iris reveals.
    - **Tactile & Genre-Signature Transitions (`250–600 ms`)**: Bespoke procedural `.yafx` transitions tuned to the project's visual world (e.g., organic ink/paper/burn reveals, prism/chromatic dispersion, subtle scanline/glitch cuts, or clean brand-accent wipes).
  - **Cohesion Over Randomness**: Maintain **1–2 consistent transition families** across an edit rather than mixing unrelated novelty transitions on every cut.
- **Procedural Vector Callouts, Charts & Motion Graphics (`type: "graphic"`)** *(for grid alignment, 1080p type scale, tuned spring presets, hairline chart growth, and counter anti-jitter rules, load [motion-and-chart-design.md](motion-and-chart-design.md))*:
  - **Clarify, Never Decorate (Zero "PPT" Clutter)**: Use animated vector callouts (trim-path arrows, focus frames, compact data charts via `.svg` `vector_style` or Lua `CanvasPass`) only when pointing to a concrete UI target, illustrating a mechanism, or visualizing real numbers. When clean footage and subtitles already carry the point, stay clean—never add decorative icons, floating badges, or multi-bullet slide walls.
  - **Element Cap, Harmony & Subtle HDR**: Cap simultaneous vector callouts at **1–2 elements** (`1` pointer/frame + `1` compact label) inside safe margins, adhering strictly to the single neutral + single accent palette (`>= 4.5:1` contrast) and full post-entrance reading hold (`words/3 + 1.0 s`). Keep optional HDR bloom restrained to crisp edge lift on dark frames—never muddy neon wash.
- **Track Matte Cutouts (`tracks[].matte`)**:
  - **High-Impact, Low-Frequency**: Reserve Track Matte cutouts (e.g., bold display typography revealing footage, or clean rounded-card video framing via `alpha` / `luma` mattes) for **1–2 structural beats** (opening hook, chapter card, or hero inset)—never repeat on every cut.
  - **Legibility First**: Typography mattes require **ultra-bold, short words (`1–3` words)** over high-contrast footage against a clean solid or dark backdrop. Never matte thin fonts, multi-line body copy, or low-contrast busy frames where letterforms dissolve.
- **One focal effect at a time & No Whole-Frame Beat Spam**: Never stack multiple loud filters, heavy strokes, neon glows, kinetic stickers, and busy transitions onto the same moment. Never pulse, zoom, shake, or flash the *entire frame* on every musical beat—sync **small local elements** (a word highlight, stroke, or badge accent) to individual beats and reserve full-frame switches for structural cuts. Never add fake bottom playback progress bars or permanent corner `Scene 02` debug labels unless explicitly requested.
- **Motion Physics, Stagger & Anti-Freeze Holds**:
  - **Restrained Scale & Rotation**: Scale cards, badges, and titles in from **`0.90–0.96 → 1.0`** paired with `opacity 0 → 1` (**never** scale text/UI from `0.0`); keep decorative tilt/rotation subtle (`<= ±6°`).
  - **Choreographed Stagger & GPU-Clean Properties**: Offset grouped items by **`60–120 ms`** (word-by-word reveals `40–60 ms`) rather than moving everything in lockstep or repeating identical `fade-up 40 px` on every element. Animate `transform` and `opacity`—never keyframe `font_size` frame-by-frame (causes glyph kerning jitter). During `1.5–3.0 s` reading holds, keep subtle long-period (`6–12 s`) ambient drift/push-in so static cards or stills never feel frozen.
- **Title, Container & Transition Timing**:
  - **Overlay Titles Over Live Footage**: Superimpose chapter and section titles directly onto clean establishing shots (neutral text + soft shadow or subtle pill) rather than inserting dead full-black intertitle slates that stall visual momentum (unless deliberately styling a formal cinema/documentary act break).
  - **Stagger Outgoing Text, Containers & Incoming Text**: Exit old text completely *before* resizing/morphing cards or bringing in new labels—never stack fresh text over dimmed-but-still-visible old text, and never shrink paragraph text alongside a shrinking container into illegible micro-pixels.
  - Fade opening titles out **before** a major transition so text and transition never fight for attention; use `ease_out` for entrances and `ease_in` for exits.

---

## 3. Typography, Color & Safe-Zone Discipline

- **Cohesive Palette**: Pick **1 neutral text color** (typically `#FFFFFFFF` or warm off-white `#F7F5F0FF`) and at most **1 restrained accent color** derived from the footage or brand. Avoid clashing rainbow keyword highlights.
- **Legibility, Grid Anchors & Contrast**: Enforce `>= 28 px` minimum text size on `1080p` canvases and `>= 4.5:1` foreground/background contrast. Reuse **`2–3` consistent X-axis grid anchors** across scenes (left-align multi-line body copy; center only short standalone titles). Prefer clean font-weight hierarchy, subtle dark pill backgrounds (`#00000099`–`#000000BB`), soft drop shadows, or crisp thin strokes (`2–3 px`) over heavy outlines or garish glow effects.
- **Reading-Time Budget, Tabular Numbers & Stationary Karaoke**:
  - **Post-Entrance Reading Hold**: Keep text stationary *after* its entrance finishes for at least **`(words / 3) + 1.0 s`** in English (**`(chars / 4.5) + 1.0 s`** in Chinese)—never cut away the instant an entrance animation settles.
  - **Monospace or Fixed-Edge Anchors for Live Numbers**: Use a **monospace font or fixed left/right edge anchor** on animated counters, prices, timers, and KPIs so changing digits never jiggle horizontally.
  - **Honest, Non-Reflowing Karaoke Captions**: Never fabricate word-by-word karaoke timestamps by dividing a sentence's duration evenly across words (use real word-level alignment, or stick to clean phrase subtitles). Highlight active words via color/opacity/pill—never change active-word font weight or size in a way that shifts sibling words horizontally.
- **Protect Faces & Action**: Never place titles, badges, or subtitles across a speaker's face, eyes, or primary visual action.
- **Platform Safe Zones**:
  - **`9:16` Vertical (Douyin / TikTok / Reels / Shorts)**:
    - Top margin: keep titles **below `12%`** from the top edge (status bar, search/following tabs).
    - Bottom margin: keep subtitles **above `16%`–`20%`** from the bottom edge (caption block, audio marquee, progress bar).
    - Right margin: avoid the **rightmost `12%`–`15%`** (avatar, like, comment, bookmark, share icons).
  - **`16:9` Horizontal (YouTube / Bilibili / Web)**:
    - Keep all titles and lower-thirds inside a **5%–8% outer title-safe margin**; keep subtitles in the lower 10%–18% band with at most 2 concise lines.
- **Subtitle Line Budget**: Cap subtitles at **1–2 lines**, balanced line lengths, and comfortable reading speed (~12–16 Chinese characters or ~35–42 Latin characters per line on `16:9`; ~10–14 Chinese characters or ~22–28 Latin characters per line on `9:16`).

---

## 4. Color & Exposure Continuity

- **Respect Color Pipelines**: Check source color primaries and transfer functions before cutting. Never leave Log (S-Log3, C-Log, Apple Log) or HDR (HLG/PQ) footage unconverted and washed out on an SDR Rec.709 timeline.
- **Adjacent-Shot Consistency**: Watch for jarring exposure jumps or wild white-balance shifts between consecutive shots of the same scene. Apply subtle per-clip exposure/white-balance matching or separate mismatched clips with an intentional B-roll / scene-change beat.
- **Unified Adjustment Layers Over Duplicate Clip Filters**: When applying a shared color grade, film look, or subtle vignette across multiple consecutive shots or tracks, place **one adjustment layer** above them rather than duplicating identical filter stacks onto every clip. Reserve per-clip color filters for shot-specific normalization underneath the shared look.

---

## 5. Honest Pushback & Narrative Anti-Fabrication

Before authoring the timeline / `draft.json`, **call out real conflicts honestly** and **never fabricate unrecorded facts**:
- **Zero Narrative or Data Fabrication & No "See-Say" Clichés**: Never invent emotions, relationships, plot events, or statistics that neither the footage nor the user stated. Preserve exact proper nouns (places, brands, concrete events) accurately; avoid wallpaper "see-say" narration (*"a cat is sleeping on the floor"*, except in literal step tutorials) and stale social clichés (*"家人们谁懂啊"*, *"原来快乐如此简单"*). Silent-shot side notes (`<= 15` chars/words) may state **only observable facts**; mark illustrative placeholder UI/numbers explicitly as *illustrative / 示意*.
- **Aspect-ratio conflict**: Source footage is ultra-wide (`2.35:1`) or `16:9` while `9:16` was requested → explicitly explain why a **3-Zone Framed Layout** (or keeping `16:9`) preserves clarity instead of blurry `4x` cropping.
- **Visual tone clash**: Source clips clash drastically in art style or lighting (e.g., bright cartoon vs. dark live-action) → flag the mismatch and propose the cleanest visual bridge (or ask the user).
- **Script / subtitle mismatch**: External subtitle text is placeholder or unrelated to the actual video → flag it clearly rather than pretending it fits.
- **Insufficient media budget**: Source footage is too short, too low-resolution, or lacks transition handles → report the exact constraint and offer concrete alternatives (never silently freeze a video's last frame for seconds just to pad missing B-roll).

---

## 6. Composition & Subject-Readability Veto Checklist

Inspect **1 overview contact sheet** *(via `video-inspect`, preferring `--contact-sheet auto --by-scene` for multi-shot coverage; strictly for global exposure/color continuity and black-frame checks—never rely on thumbnail grids to judge text legibility or UI clearance)* **plus `1–3` full-resolution representative content frames** (e.g., hook title, densest two-line caption/callout, mixed-aspect framing, and color grade). Use `--safe-area` (`auto` / `vertical-9x16` / `reels-ads` / `title-safe`) to verify platform UI margins visually, `--show-bounds` when diagnosing text/callout overlap, `--crop` to verify small code/UI text legibility, and `--onion` to verify smooth motion/easing trajectories; pair with `audio-inspect` (`--waveform` + `audio at`) to catch clipped speech, drowned VO, or unintended silent gaps. On each full-resolution frame, **explicitly report the vertical zone (`%`) of the primary subject/face/active UI vs. overlaid titles/captions** before approving. The review **MUST FAIL** if **any** of the following is true:

- [ ] Main subject or UI text is cropped off-frame, cut in half, or reduced to unrecognizable/blurry pixels from excessive scaling (`scale > 1.8`).
- [ ] Title or subtitle overlaps a face or active UI target, clips at canvas edges, collides with `9:16` platform UI zones, lacks `>= 4.5:1` contrast, disappears before `(words/3 + 1.0 s)` / `(chars/4.5 + 1.0 s)` reading time, or jitters from per-frame `font_size` scaling / unanchored counters.
- [ ] Stylized effects look muddy, visually fight with overlaid text, stack `> 2` simultaneous "PPT-style" vector callouts, use illegible thin-font Track Matte cutouts, pulse the whole frame on every beat, or add unrequested fake player chrome.
- [ ] Color or exposure looks washed out (unconverted Log/HDR) or harshly mismatched across adjacent shots.
- [ ] Frame composition looks accidental (e.g., raw unframed black pillarboxes/letterboxes, misaligned overlays, dead opaque black title slates, or orphaned single-character subtitle wraps).
- [ ] Spoken dialogue is clipped mid-word or mid-sentence, or drowned out by un-ducked BGM.

**Never mark visual inspection as passed merely because "pixels are not black."**
