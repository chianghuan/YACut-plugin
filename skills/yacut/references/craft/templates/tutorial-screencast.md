# Tutorial & Screencast (教程与录屏讲解)

For IDE/coding walkthroughs, SaaS demos, and technical guides where **razor-sharp UI legibility, zero wasted waits, and unambiguous step clarity** drive completion.

## 1. Deliverable Spec
- **Canvas & Sharpness**: `16:9` (`1920x1080` minimum; `2560x1440` / `3840x2160` preferred for dense code/UI). Never downscale `< 1080p`. For `9:16` quick-tip shorts (`45–75 s`), use **3-Zone Framed Vertical Layout**. Export at text-preserving quality (`CRF <= 18` equivalent).
- **FPS, Duration & Loudness**: `30` or `60 fps` CFR (crisp cursor/scroll, zero A/V drift). Length follows step count (`N`) & wait compression (`45–90 s` single-tip; `2–15+ min` walkthrough). Target `-14 LUFS` (web) or `-16 LUFS` (course), True Peak `<= -1.0 dBTP`.

## 2. Structure & Elastic Phase Skeleton (Outcome → Context → Steps → Recap)
Derive `[start, end) ms` from step count (`N`), complete spoken instructions, and wait-compressed intervals:

| Phase & Cardinality | Speed / Cadence | Editorial Goal, UI Framing & Audio Grammar |
| :--- | :--- | :--- |
| **1. Outcome Hook (先看成品)** (`1–2` shots) | `1.0x` · `~3–6 s` | Working result, before/after, or exact problem solved—never empty desktop, login screens, or *"大家好…"*. `>= 1080p` canvas (or 3-Zone on `9:16`); outcome title clears window controls. |
| **2. Prerequisites** (`1` beat, opt. `< 60 s`) | `1.0x` | State versions, starting state, or tools in 1 lower-third or checklist pill. PiP (`18%–22%` width) in an inactive corner; BGM `-30 dB` or off. |
| **3. Numbered Steps (分步实操)** (`× N`, `~75%–85%`) | `1.0x` clicks/VO; `2.0x–4.0x` waits | `Step 0k` badge: **Tell → Show Action → Verify Output**. Keep decisive clicks/commands at `1.0x`; speed-compress waits/typing (`2.0x–4.0x`, mute sped-up audio). `<= 1.8x` crop or `<= 2` vector callouts (`type: "graphic"`); `#000000CC` shortcut pills. |
| **4. Recap & Close (总结)** (`1–2` beats) | `1.0x` + `>= 3.0 s` hold | Final working output + stationary 2–3 line recap/repo pointer held for reading time + `500–800 ms` tail. Hide PiP if bottom terminal is active. |

## 3. Time Compression, PiP & Audio Discipline
- **Wait Compression (`static_ranges`)**: Cut cursor wandering, window hunting, typos, and `> 350 ms` dead air while keeping CLI flags/instructions intact with breath padding. Run `video-inspect --detect-scenes` to find idle `static_ranges` (builds, installs, progress bars), then ramp `2.0x–4.0x` or bridge via `200–350 ms` `.yafx` time-skip. **Mute raw audio on accelerated clips** (no chipmunk/keyboard clatter); verify A/V drift `< 50 ms`.
- **Webcam PiP**: Full-frame/`1.10x` cam on Hook/Recap; shrink to `18%–22%` width (eyes/mouth/chin clear, opt. rounded-card **Track Matte** `tracks[].matte`) in an inactive corner—or **hide PiP** when dense code, bottom terminals, or corner menus need space. Never freeze a finished UI clip's last frame to pad VO.
- **Audio Hygiene**: Voice clarity first (`-14` to `-16 LUFS`). Deep tutorials work best with **zero BGM**; if used, cap at **`-28` to `-34 dB`** (no vocals/melodies). Suppress keyboard hammering; at most a soft `-22 dB` UI tick on chapter/keystroke badges.

## 4. UI Legibility, Skia Vector Callouts & Anti-Patterns
- **Sharp Focus**: Keep `scale <= 1.8x` on `1080p` captures (zoom deeper only from 4K/Retina), or highlight at `1.0x–1.5x` with a dimmed surround (`opacity: 0.35`).
- **Skia / Vector Callouts & Pills**: Use `type: "graphic"` (`.svg` `vector_style` trim-paths or Lua `CanvasPass`) for pointer arrows, focus boxes, or compact annotations on exact buttons/flags/terminal lines—max **1–2 simultaneous elements**, exit old callouts before panning/next step. Render shortcuts/CLI flags (`⌘ + Shift + P`, `yacut validate --json`) in `#000000CC` pills (1 neutral + at most 1 accent `#66D9EFFF`). Never cover the active cursor, terminal prompt, or target code line.
- **Avoid**: `15–30 s` unedited `npm install` or slow typing at `1.0x`; `3x` zoom on `1080p` or `CRF > 23` smearing text; subtitles/PiP over bottom terminals or IDE status bars; loud BGM or cartoon *whoosh/ding* SFX per click.

## 5. Verification Checkpoints
1. **Outcome hook**: Native `>= 1080p` glyph sharpness; title clears active window controls.
2. **Deepest zoomed code/UI step (`1.3x–1.8x`)**: `video-inspect --crop` (`scale <= 1.8x`) and `--show-bounds` confirming callouts/pills clear the active cursor/line.
3. **Bottom-terminal & recap**: Subtitles and PiP clear of terminal prompt, status bar, and final output inside safe zones.
