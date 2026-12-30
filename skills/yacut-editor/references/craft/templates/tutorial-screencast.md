# Industry Template: Tutorial & Screencast (教程与录屏讲解)

Best for coding/IDE walkthroughs, software & SaaS tutorials, workflow demos, and technical explainers where **razor-sharp UI legibility, zero wasted wait time, and unambiguous step-by-step clarity** drive completion.

> Inherits Tier-1 guardrails from [aesthetic-guardrails.md](../aesthetic-guardrails.md) (`scale <= 1.8x`, 3-Zone framing, `>= 4.5:1` contrast, reading holds, safe zones) and [pacing-and-storyboard.md](../pacing-and-storyboard.md) (speech breath margins & splice micro-fades).

---

## 1. Deliverable Spec
- **Aspect Ratio & Sharpness**: `16:9` (`1920x1080` minimum; `2560x1440` or `3840x2160` preferred for dense code/UI). Lock resolution upfront—never downscale `< 1080p`. For `9:16` quick-tip shorts (`45–75 s`), use **3-Zone Framed Vertical Layout**. Export at high text-preserving quality (`CRF <= 18` equivalent) so terminal glyphs never smear.
- **FPS**: `30` or `60 fps` CFR so cursor motion and scrolling stay crisp with zero A/V drift.
- **Duration & Loudness**: Driven by step count (`N`) & wait-compressed action (`45–90 s` single-tip; `2–15+ min` full walkthrough). Target `-14 LUFS` (web) or `-16 LUFS` (course), True Peak `<= -1.0 dBTP`.

---

## 2. Structure & Pacing Breakdown (Outcome → Context → Steps → Recap)

| Section | Structural Span | Editorial Goal & Execution |
| :--- | :--- | :--- |
| **1. Outcome Hook (先看成品)** | Opening `1–2` sentences (`~3–6 s`) | Open on the working result, before/after, or exact problem solved—**never** empty wallpaper, login screens, or *"大家好…"*. |
| **2. Prerequisites & Scope (前置环境)** | `1` concise beat *(optional `< 60 s`)* | State versions, starting state, or required tools in 1 lower-third or checklist pill. |
| **3. Numbered Chapters (分步实操)** | `× N` steps (`~75%–85%`) | Numbered chapters (`Step 01 · Configure...`), **Tell → Show Action → Verify Output**. Speed-compress waits/typing (`2.0x–4.0x`); keep decisive clicks/commands at `1.0x`. |
| **4. Verification & Recap (结果验证与总结)** | Final proof + `>= 3.0 s` recap hold | Show final working output, display a 2–3 line recap or repo/doc pointer held for full reading time, plus `500–800 ms` tail. |

---

## 3. Cut Grammar, Time Compression & PiP Discipline
- **Dead-Time & Speech Pruning**: Cut cursor wandering, window hunting, typos/backspacing, and `> 350 ms` dead air while preserving complete spoken instructions/CLI flags with standard breath margins (`pacing-and-storyboard.md` §5).
- **Automated Wait Compression (`static_ranges`)**:
  - Pre-screen raw recordings with **`video-inspect` (`--detect-scenes`)** to locate idle **`static_ranges`** (builds, installs, progress bars), then speed-ramp (`2.0x–4.0x`) or bridge with a `200–350 ms` `.yafx` time-skip transition.
  - **Mute raw audio on accelerated clips** (eliminates chipmunk noise & keyboard clatter) and verify **zero A/V drift (`< 50 ms`)**.
- **Webcam PiP & Clip Hand-Off**: Use full-frame/`1.10x` speaker cam on Hook/Recap, then shrink PiP (`18%–22%` width, keeping eyes/mouth/chin visible) in an inactive corner—or **hide PiP completely** whenever dense code, bottom terminals, or corner menus need space. Never freeze a finished UI clip's last frame to pad VO.

---

## 4. Audio & Mixing Discipline
- **Voice Intelligibility First**: Spoken instructions, flags, and filenames must be effortless (`-14` to `-16 LUFS`).
- **BGM & Click Hygiene**: Deep tutorials often work best with **zero BGM**; if adding a focus bed, keep it strictly at **`-28` to `-34 dB`** (no vocals/distracting melodies). Suppress loud keyboard hammering on cutaways; use at most a soft `-22 dB` UI tick on chapter/keystroke badges.

---

## 5. Visual Layout, UI Legibility & Animated Vector Callouts
- **UI Focus Without Blurry Zoom**: Respect `scale <= 1.8x` on `1080p` captures (zoom deeper only from native `4K`/Retina sources), or highlight targets at `1.0x–1.5x` with a dimmed surround (`opacity: 0.35`).
- **Animated Vector Callouts & Rounded PiP**:
  - Use procedural vector callouts (`type: "graphic"` via `.svg` `vector_style` trim-paths or Lua `CanvasPass`) to draw a clean pointer arrow, focus rectangle, or compact annotation onto the exact button, CLI flag, or terminal line—cap at **1–2 simultaneous elements**, clear outgoing callouts before panning/next step, zero PPT clutter.
  - Optional webcam PiP can use a **rounded-card Track Matte** (`tracks[].matte`) for soft framing—still hiding whenever bottom terminals/code need the corner.
- **Keystroke Pills & Non-Obstruction**: Render shortcuts/CLI flags (e.g., `⌘ + Shift + P`, `yacut validate --json`) in a `#000000CC` pill (1 neutral + at most 1 accent `#66D9EFFF`). Exit old callouts *before* panning/resizing windows; **never cover the active cursor, terminal prompt, or target code line**.

---

## 6. Genre-Specific Anti-Patterns (Avoid)
- ❌ Leaving `15–30 s` of unedited `npm install` / progress-bar waiting or slow typing at `1.0x`.
- ❌ Zooming `3x` into `1080p` captures or exporting at low bitrate (`CRF > 23`) until terminal text smears.
- ❌ Parking subtitles or webcam PiP on top of the active bottom terminal line or IDE status bar.
- ❌ Loud upbeat BGM or cartoon *whoosh/ding* SFX on every cursor click.

---

## 7. Elastic Phase Skeleton & Event Checkpoints

Derive `[start, end) ms` from **step count (`N`), complete spoken instructions, and wait-compressed intervals**:

| Phase / Slot & Cardinality | Speed & Cadence | Duration Driver | UI Framing, Audio & Callout Grammar |
|---|---|---|---|
| **1. Outcome Hook** (`1–2` shots) | `1.0x` (`~3–6 s`) | Live result / before-after + opening VO | `>= 1080p` canvas (or 3-Zone on `9:16`); outcome title clears UI |
| **2. Prerequisites** (`1` beat, opt.) | `1.0x` | Version/env check + checklist hold | Concise checklist pill; PiP (`18%–22%`) in inactive corner; BGM `-30 dB` or off |
| **3. Step Loop** (`× N`: *Tell → Act → Verify*) | `1.0x` clicks/VO; `2.0x–4.0x` waits | Unclipped spoken instruction + live UI feedback | `Step 0k` badge; `<= 1.8x` crop or `<= 2` vector callout arrow/frame (`type: "graphic"`); `#000000CC` shortcut pill; mute sped-up audio |
| **4. Recap & Close** (`1–2` beats) | `1.0x` + `>= 3.0 s` steady | Final output proof + stationary summary/URL hold | Hide PiP if bottom terminal is active; clean `500–800 ms` tail |

**Representative Checkpoints (1 Overview Sheet + 1–3 Frames)**:
1. **Outcome hook** — Native `>= 1080p` glyph sharpness and title clearance from active window controls.
2. **Deepest zoomed code/UI step (`1.3x–1.8x`)** — Verify crisp legibility via `video-inspect --crop` (`scale <= 1.8x`) and `--show-bounds` so pills/callouts clear the active cursor/line.
3. **Bottom-terminal & recap** — Subtitles and PiP completely clear of terminal prompt, status bar, and final output.
