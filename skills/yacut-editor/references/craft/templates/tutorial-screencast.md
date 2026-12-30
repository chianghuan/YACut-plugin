# Industry Template: Tutorial & Screencast (教程与录屏讲解)

Best for coding/IDE walkthroughs, software & SaaS tutorials, workflow demos, and technical explainers where **razor-sharp UI legibility, zero wasted wait time, and unambiguous step-by-step clarity** drive completion.

---

## 1. Deliverable Spec
- **Aspect Ratio**: `16:9` (`1920x1080` minimum; `2560x1440` or `3840x2160` preferred for dense code/UI). Lock canvas resolution upfront—never downscale below `1080p` or change resolution mid-pipeline. For `9:16` quick-tip shorts (`45–75 s`), place wide screen captures inside the **3-Zone Framed Vertical Layout** (`scale <= 1.8x`).
- **FPS**: `30 fps` or `60 fps` constant frame rate (CFR) so cursor motion and scrolling stay crisp and A/V sync never drifts.
- **Typical Duration**: Derived from operational step count (`N`) & wait-compressed action length (e.g., `45–90 s` single-tip short or `2–15+ min` full walkthrough—never rush live verification or freeze last frames to hit a fixed length).
- **Loudness Target**: `-14 LUFS` (YouTube / Bilibili) or `-16 LUFS` (long-form course lecture), True Peak `<= -1.0 dBTP`.
- **Export Quality Discipline**: Text-dense screen captures require higher bitrate / lower compression (e.g., CRF `<= 18` equivalent) so terminal glyphs and thin UI borders never smear.

---

## 2. Structure & Pacing Breakdown (Outcome → Context → Steps → Recap)

| Section | Structural Span | Editorial Goal & Execution |
| :--- | :--- | :--- |
| **1. Outcome Hook (先看成品)** | Opening `1–2` sentences (`~3–6 s`) | Open directly on the working result, before/after comparison, or exact problem solved—**never** open on empty desktop wallpaper, login prompts, or *"大家好，今天给大家录一期…"*. |
| **2. Prerequisites & Scope (前置环境)** | `1` concise setup beat *(optional in `< 60 s` single-tip shorts)* | State versions, starting state, or required tools in 1 lower-third or checklist card so viewers immediately know they are in the right place. |
| **3. Numbered Chapters (分步实操)** | `× N` operational steps (`~75% – 85%`) | Group into numbered chapters (`Step 01 · Configure...`). Follow **Tell → Show Action → Verify Output** per step. Compress silent waiting/typing (`2.0x–4.0x`), keep decisive clicks/commands at `1.0x`. |
| **4. Verification & Recap (结果验证与总结)** | Final proof + stationary recap (`>= 3.0 s` post-entrance hold) | Show the final working output clearly, display a clean 2–3 line recap or repo/doc pointer held for `(words/3 + 1.0 s)`, and keep `500–800 ms` audio/visual tail. |

---

## 3. Cut Grammar, Time Compression & Speech Integrity
- **Aggressive Dead-Time Pruning**:
  - Cut cursor wandering, window hunting, accidental typos/backspacing, and stumbles (`> 350 ms` dead air).
  - **Speech-Boundary Integrity**: Preserve complete spoken phrases (`40–80 ms` waveform edge, or `80–120 ms` pre / `150–220 ms` post word-ASR margin, `20 ms` micro-fades)—never clip final syllables or CLI flags mid-word.
- **Purposeful Time Compression (Progress Bars & Boilerplate)**:
  - Speed-ramp (`2.0x–4.0x`) or bridge with a clean `200–350 ms` `.yafx` time-skip transition (e.g., soft optical dissolve or subtle directional slide) over build logs, package installs, and long typing stretches.
  - **Mute raw audio on accelerated clips** (eliminates chipmunk noise and harsh mechanical keyboard clatter) and verify **zero A/V duration drift (`< 50 ms`)** across every speed-changed segment.
- **Webcam Picture-in-Picture (PiP) & Clip-Length Hand-Off**:
  - Use full-frame or `1.10x` speaker cam during the Hook/Recap if charismatic, then shrink PiP (`18%–22%` width, keeping **both eyes, mouth, and chin** visible) in a non-active corner—or **cut away from PiP entirely** whenever dense code, bottom terminal prompts, or corner menus need room.
  - When a recorded UI action finishes earlier than its spoken explanation, transition cleanly to the next live view, speaker cam, or summary card—**never silently freeze the recording's last frame** for seconds to pad duration.

---

## 4. Audio & Mixing Discipline
- **Voice Intelligibility Above All**: Spoken instructions, flags, and filenames must be effortless to hear (`-14` to `-16 LUFS`).
- **BGM Restraint (Silence Is Valid)**: Deep technical tutorials often work best with **zero BGM**. If adding a subtle focus bed (minimal ambient / instrumental lo-fi), keep it strictly at **`-28` to `-34 dB`** under speech with zero vocal samples or distracting melodies.
- **Keyboard & Click Hygiene**: Suppress loud keyboard hammering and rapid mouse-click transients during silent typing cutaways; use at most a soft `-22 dB` UI tick when a chapter badge or keystroke callout appears.

---

## 5. Visual Layout, UI Legibility & Safe Zones (`scale <= 1.8x`)
- **Never Over-Zoom Low-Res Screen Captures**:
  - Respect `scale <= 1.8x` on `1080p` recordings—zooming `2.5x–4x` turns code and menu labels into blurry pixels. Only zoom deeper when cropping natively from a `4K` / Retina source into a `1080p` timeline, **or** highlight the target region at `1.0x–1.5x` using a crisp accent border / dimmed surround (`opacity: 0.35`).
- **Animated Vector Callouts & Rounded PiP Framing**:
  - Use procedural vector callouts (`type: "generator"` via `.svg` `vector_style` trim-paths or Lua `CanvasPass`) to draw a clean pointer arrow, focus rectangle, or compact annotation onto the exact button, CLI flag, or terminal line—cap at **1–2 simultaneous elements**, clear outgoing callouts before panning or advancing steps, and avoid slide-deck ("PPT") clutter.
  - Optional webcam PiP windows can use a clean **rounded-card Track Matte** (`tracks[].matte`) for soft framing without distracting borders—still hiding PiP whenever dense code or bottom terminals need the corner.
- **Keystroke Callouts & Text-vs-Window Stagger**:
  - Render shortcuts and CLI flags (e.g., `⌘ + Shift + P`, `yacut validate --json`) inside a high-contrast dark pill (`#000000CC`) with **1 neutral text color** (`#FFFFFFFF`) + **at most 1 accent** (`#66D9EFFF` or brand accent).
  - Exit old callout text *before* resizing/panning windows or panels, then bring new labels in—never shrink dense text alongside a shrinking container into illegible micro-pixels.
- **Strict Non-Obstruction Rule**:
  - Dynamically check where the active cursor, terminal prompt, or IDE diagnostics live before placing subtitles, chapter tags, or PiP—**never cover the exact line of code or button being clicked**.

---

## 6. Genre-Specific Anti-Patterns (Avoid)
- ❌ Leaving `15–30 s` of unedited `npm install` / progress-bar waiting or slow one-finger typing at `1.0x`.
- ❌ Zooming `3x` into a `1080p` screen capture or exporting at low bitrate (`CRF > 23`) until terminal text turns unreadable.
- ❌ Parking subtitles or a webcam PiP box directly on top of the active bottom terminal line or IDE status bar.
- ❌ Loud upbeat BGM or cartoon *whoosh/ding* SFX on every cursor click.

---

## 7. Elastic Phase Skeleton & Event Checkpoints

Derive `[start, end) ms` timestamps from **real step count (`N`), complete spoken instructions, and speed-compressed wait intervals**—never force a multi-step walkthrough into a fixed 36 s toy timeline:

| Phase / Slot & Cardinality | Speed & Cadence | Duration Driver | UI Framing, Audio & Callout Grammar |
|---|---|---|---|
| **1. Outcome Hook** (`1–2` shots) | `1.0x` (`~3–6 s`) | Live result / before-after proof + complete opening VO sentence | Full `>= 1080p` canvas (or 3-Zone on `9:16`); outcome title clears active UI; zero window-hunting filler |
| **2. Prerequisites** (`1` beat, optional in shorts) | `1.0x` | Spoken version/env check + checklist reading time `(words/3 + 1.0 s)` | Concise checklist pill (`scale 0.92→1.0`); speaker PiP (`18%–22%`) in inactive corner; BGM `-30 dB` or off |
| **3. Step Loop** (`× N` steps: *Tell → Act → Verify*) | `1.0x` clicks/VO; `2.0x–4.0x` waits/typing | Unclipped spoken instruction (`80–120 ms`/`150–220 ms` pad) + live UI feedback | `Step 0k` badge; `<= 1.8x` focus crop or `<= 2` animated vector callout arrow/frame (`type: "generator"`); `#000000CC` shortcut pill; mute accelerated typing/build audio |
| **4. Recap & Close** (`1–2` beats) | `1.0x` + `>= 3.0 s` steady | Final working output verification + stationary summary/URL reading hold | Hide PiP if bottom terminal is active; clean `500–800 ms` audio/visual tail (never freeze last frame to pad) |

**Representative Checkpoints (1 Overview Sheet + 1–3 Frames)**:
1. **Outcome hook frame** — Native `>= 1080p` UI glyph sharpness and title clearance from active window controls.
2. **Deepest zoomed code/UI step (`1.3x–1.8x`)** — Crisp text legibility (`scale <= 1.8x`) and shortcut pill clear of active cursor/line.
3. **Bottom-terminal & recap frame** — Subtitles and webcam PiP completely clear of terminal prompt, status bar, and final output.
