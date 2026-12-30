# Industry Template: Talking-Head Fast Cut (口播快剪)

Best for knowledge sharing, founder updates, commentary, reviews, tutorials, and educational shorts where **spoken clarity and idea density** drive viewer retention.

---

## 1. Deliverable Spec
- **Aspect Ratio**: `9:16` (`1080x1920`) for Douyin / TikTok / Reels / Shorts, or `16:9` (`1920x1080`) for YouTube / Bilibili.
- **FPS**: Match source (`30 fps` standard; `60 fps` only if source is 60 fps).
- **Typical Duration**: Derived from pruned spoken argument density (commonly `30–90 s` short-form or `3–10+ min` long-form—driven by complete semantic blocks, never arbitrary time caps).
- **Loudness Target**: `-14 LUFS` (short-form / YouTube / Bilibili) or `-16 LUFS` (long-form lecture/podcast).

---

## 2. Structure & Pacing Breakdown

| Section | Structural Span | Editorial Goal & Execution |
| :--- | :--- | :--- |
| **Hook (黄金开场)** | First `1–2` clauses (`~1.5–3.5 s` grab) | Open directly on the sharpest claim, counter-intuitive question, or promised outcome. Cut any *"大家好，今天我们来聊…"* filler unless explicitly requested. |
| **Setup / Problem** | `1–2` tight sentences (`~8%–15%`) | Frame the pain point or stakes concisely. Introduce a crisp keyword card or chapter label. |
| **Core Points (干货主体)** | `× N` argument blocks (`~70%–80%`) | Group consecutive sentences into **semantic argument blocks** (*Claim → Mechanism → Proof → Takeaway*; `2–4` in shorts, `3–7` in long-form)—never trigger a random new animation on every subtitle line. Refresh visual framing every **4–7 s** via B-roll, visual cards, or subtle `1.10x–1.16x` punch-ins. |
| **Summary & CTA (收尾引导)** | Final takeaway + `1` CTA (`+ 500–800 ms` tail) | Deliver one memorable one-liner takeaway + single CTA (follow / comment / link). Hold `500–800 ms` visual/audio tail before fade-out. |

---

## 3. Cut Grammar & Speech Editing Rules
- **Dead-Air & Stumble Removal**:
  - Trim silences longer than **`300–400 ms`** and obvious "uh/um/重录" retakes (split mid-sentence filler deletions into separate clips; on repeated lines, drop early stumbles and keep the final clean take, then read back the spliced transcript for grammatical continuity).
  - **Preserve breath padding by signal source**: `40–80 ms` around waveform/silence-edge cuts, or `80–120 ms` pre / `150–220 ms` post around word-level ASR timestamps so quiet leading syllables stay intact.
  - Apply **`15–30 ms` audio micro-fades** on every dialogue splice to eliminate clicks.
- **Handling Jump Cuts**:
  - Option A (**Subtle Punch-In**): Alternate `1.00x` and `1.12x–1.18x` centered on the speaker's eye-line (never exceed `1.8x`; keep eyes near the upper-third line).
  - Option B (**B-Roll / Visual Proof with L-Cut**): Keep the speaker's voice continuous while cutting to relevant B-roll, a clean procedural vector chart/callout (`type: "generator"`, capped at `1–2` elements in the 1-neutral + 1-accent palette), or demo footage for `2–5 s`, then return cleanly on a new sentence. If a demo clip ends before the sentence finishes, cut back to the speaker or a takeaway card immediately—**never freeze the demo's last frame** for seconds to pad time.
- **Speaker Choreography & Anti-Monotony Check**:
  - Vary speaker presence purposefully across argument blocks (full-frame speaker → split-screen / side card → optional rounded-card Track Matte corner presenter window) instead of parking a static corner avatar beside swapping cards all video. Any small presenter window must keep **both eyes, mouth, and chin** clear across head movement.
  - **Lead & Yield Stagger**: Let the speaker window reframe/yield *before* a large headline or evidence card lands, and clear old callouts before incoming text enters.
  - Audit the Edit Script to eliminate adjacent identical card layouts, mechanical `A-B-A-B` loops, `>= 3` consecutive effects from one motion family, or `> 4 s` of static hold without new reading value.
- **Transitions**: **95%+ clean hard cuts.** Reserve `.yafx` transitions (`250–400 ms`—e.g., a subtle optical dissolve, soft luma fade, or clean chapter-wipe `.yafx` generated to match topic cards) strictly for major chapter switches.

---

## 4. Audio & Mixing Discipline
- **Dialogue First**: Voice is the hero. Target clear speech presence around `-14 LUFS` integrated.
- **BGM Ducking**: Optional understated background bed (lo-fi / minimal pulse) kept at **`-26` to `-32 dB`** under speech (barely felt, never competing). Ramp smoothly over `300 ms` at intro/outro.
- **SFX Restraint**: At most **1 subtle pop/tick** (`-18` to `-22 dB`) when a key point badge or chapter number enters—never spam cartoon whooshes on every subtitle word.

---

## 5. Visual Layout, Subtitles & Safe Zones
- **Landscape Source into `9:16`**:
  - If the speaker is framed wide in `16:9` and cropping to `9:16` would require `scale > 1.8x` or cut off hand gestures/visual aids, use the **3-Zone Framed Vertical Layout** (`scale: 1.0` center band, hook title above, subtitles below).
  - Only center-crop if `scale <= 1.8x`, source is 4K/high-res, and the speaker's face stays sharp and centered.
- **Typography**:
  - **1 neutral subtitle color** (`#FFFFFFFF`) + **at most 1 accent color** (e.g., warm amber `#FFD166FF` or brand accent) for 1–2 emphasized keywords per sentence.
  - Use a clean dark pill (`#000000A6`) or crisp thin stroke (`2–3 px`) so captions remain readable over bright shirts or backgrounds.
- **Safe-Zone Placement (`9:16`)**:
  - Top chapter/hook title: **below `12%`** from top edge, never touching the speaker's forehead.
  - Subtitles: **above `18%`** from bottom edge, **left of the rightmost `12%`**, max **1–2 lines** (`10–14` Chinese chars or `22–28` Latin chars per line). Keep the subtitle baseline stable—relocate to the upper safe band **only across an entire bottom-heavy demo segment**, never bouncing up and down sentence-by-sentence.

---

## 6. Genre-Specific Anti-Patterns (Avoid)
- ❌ Chopping speech at `0 ms` with zero breath padding (creates exhausting "machine-gun" cadence).
- ❌ Word-by-word bouncing rainbow karaoke subtitles that distract from the speaker's face.
- ❌ Over-zooming a 1080p horizontal talking-head (`3.16x`) to fill `9:16`, turning the speaker into soft, pixelated mush.
- ❌ Loud upbeat BGM drowning out explanations.

---

## 7. Elastic Phase Skeleton & Event Checkpoints

Derive `[start, end) ms` timestamps from **complete breath-padded speech clauses and argument-block count (`N`)**—never chop explanations mid-thought to fit a preset duration:

| Phase / Slot & Cardinality | Visual Refresh Cadence | Duration Driver | Framing, Audio & Overlay Grammar |
|---|---|---|---|
| **Hook** (`1–2` spoken clauses) | Immediate (`1` crisp setup) | Full opening claim/question + `80–120 ms` pre-onset margin | `1.0x` (or 3-Zone); hook headline (`ease_out`, clears forehead & top `12%` margin); hard cut |
| **Problem / Stakes** (`1–2` sentences) | `3–6 s` | Spoken stakes after pruning `> 350 ms` dead air (`40–80 ms` breath kept) | Subtle `1.12x` eye-line punch-in or keyword card (`scale 0.92→1.0`); `15–30 ms` splice micro-fades |
| **Argument Blocks** (`× N` blocks: *Claim → Proof → Takeaway*) | Refresh every `4–7 s` | Complete delivery of each selected point + card reading time `(chars/4.5 + 1.0 s)` | Vary speaker presence (full speaker → L-cut B-roll/chart proof → split/side card); `.yafx` chapter bridge (`250–400 ms`) *only* across major topic switches |
| **Summary & CTA** (`1–2` sentences) | Steady hold + `500–800 ms` tail | Closing one-liner + stationary CTA reading hold + `150–220 ms` post-speech pad | Clean `1.0x` / `1.12x` speaker frame; single safe-zone CTA badge; smooth BGM tail fade |

**Representative Checkpoints (1 Overview Sheet + 1–3 Frames)**:
1. **Hook headline frame** — Top `12%` safe-zone margin and clean clearance above the speaker's forehead/eyes.
2. **Speaker + B-roll / side-card frame** — `scale <= 1.8x` sharpness and presenter window keeping both eyes, mouth, and chin visible.
3. **Longest 2-line subtitle & CTA frame** — Balanced wrap, `>= 4.5:1` contrast over clothing/B-roll, and right `12%` / bottom `18%` UI clearance.
