# Industry Template: Commentary / Recap & Highlight Mix (解说混剪)

Best for film/series recaps, game/esports breakdowns, launch-event summaries, news/product commentary, and highlight essays where **tight voiceover narrative alternates with un-narrated diegetic (original-audio) emotional peaks**.

---

## 1. Deliverable Spec
- **Aspect Ratio**: `16:9` (`1920x1080`) for Bilibili / YouTube, or `9:16` (`1080x1920`) for Douyin / TikTok / Reels / Shorts (use **3-Zone Framed Vertical Layout** when recapping widescreen `16:9` / `2.39:1` footage).
- **FPS**: Match source (`24 / 30 fps` standard; `60 fps` for gameplay/sports captures).
- **Typical Duration**: Driven by story-beat count (`~8–14` curated beats for `45–90 s` shorts; `3–8+ min` for multi-act recaps—never stretch filler to hit a round duration).
- **Loudness Target**: `-14 LUFS` (integrated, short-form / YouTube / Bilibili) or `-16 LUFS` (long-form essay).

---

## 2. Structure & Pacing Breakdown

| Section | Structural Span | Editorial Goal & Execution |
| :--- | :--- | :--- |
| **Cold Hook (悬念/高能开场)** | First `1` beat (`~2–4 s`) | Open on the sharpest reversal, punchline, or visual climax (either a crisp 1-line hook VO over action, or a `1.5–3 s` cold diegetic line followed immediately by a sharp VO twist). |
| **Context Setup (背景速览)** | `1–2` tight VO beats (`~10%–15%`) | Establish who, where, and what is at stake in 1–2 short punctuated sentences over establishing/character shots. |
| **Alternating Narrative Spine (解说 + 原声交替主体)** | `× N` interleaved units (`~70%–80%`, `3–8 s` per beat) | **Never narrate wall-to-wall.** Alternate **Voiceover Beats** (compress plot/analysis rapidly over curated visual evidence) with **Original-Audio Breathing Peaks** (`2–5 s` of *zero voiceover* letting iconic dialogue, crowd roars, comedic timing, or gameplay impact play cleanly). |
| **Climax & Payoff (高潮与收束)** | Final peak + `1` crisp closer (`+ 500–800 ms` tail) | Let the decisive original-audio payoff land un-interrupted, then close with one sharp verdict/callback line + single CTA. |

---

## 3. Cut Grammar & Narration–Original Audio Interleaving
- **Hybrid Beat Discipline (解说段 vs. 原声段)**:
  - **Voiceover Beats (`text` non-empty)**: Summarize and propel the arc; split narration into **short, punctuated clauses** (`8–14` Chinese chars / `10–16` Latin words per clause) so captions wrap cleanly on 1–2 lines without walls of text.
  - **Original-Audio Peaks (`VO silent`)**: Reserve for emotional turns, punchlines, key quotes, boss kills, or sound-design hits. Keep full spoken lines intact—apply `40–80 ms` waveform or `80–120 ms` pre / `150–220 ms` post ASR padding so original dialogue is never clipped mid-syllable.
  - **Target Ratio**: Roughly **65%–75% Voiceover Beats / 25%–35% Original-Audio Peaks** (at least 1 un-narrated diegetic peak every `2–3` narration beats so the viewer can breathe and feel the source material).
- **Visual-to-Word Alignment & Cut Rhythm**:
  - Cut visual footage on **clause boundaries or physical motion peaks** (`2.5–6 s` average shot length in recaps; tighten to `1.5–3 s` during montage escalations).
  - Match what the narrator describes to what is actually on screen—never leave an unrelated clip running while the VO discusses a different moment, and never freeze a shot's last frame to wait for a long sentence to finish.
  - Use **L-cuts** (`150–300 ms`) when transitioning from a VO beat into an original-audio dialogue peak so the character's voice leads naturally without a jarring slam.
- **Transitions & Graphics**: **90%+ clean hard cuts.** Use `150–300 ms` `.yafx` transitions only between major narrative chapters/flashbacks. Keep procedural vector callouts/badges (`type: "graphic"`) to `1–2` clarifying moments (e.g., character/score tag or timeline year) rather than decorating every cut.

---

## 4. Audio & Mixing Discipline (Three-Layer Ducking)
- **Layer 1 — Narration VO (Hero during VO beats)**: Level consistently around `-14` to `-16 LUFS` with `15–30 ms` splice micro-fades.
- **Layer 2 — Source Original Audio (Dynamic Two-State Bed)**:
  - **Under VO beats**: Duck source dialogue/SFX to **`-18` to `-24 dB`** (or `has_audio: false` if source speech clashes directly with narration—keep clean ambient/action SFX only when it doesn't fight VO intelligibility).
  - **During Original-Audio Peaks**: Restore source audio smoothly (`150–250 ms` ramp) to **full unity (`-14` to `-16 LUFS` matched to VO)** so there is no sudden volume drop or blast when VO hands off to the scene.
- **Layer 3 — BGM Bed**: Keep restrained (`-24` to `-30 dB` under VO; `-22` to `-28 dB` under original dialogue), ducking cleanly or dropping out briefly on heavy diegetic silence/impact beats.

---

## 5. Visual Layout, Subtitles & Safe Zones
- **Widescreen Footage in `9:16`**: Never crop `16:9` / `2.39:1` film or gameplay at `> 1.8x` to force-fill `9:16` (cuts off faces, subtitles, and HUD). Default to the **3-Zone Framed Vertical Layout** (crisp `1.0x` center band, concise topic header above, narration/dialogue captions below).
- **Two-Voice Caption Clarity**:
  - Keep **1 neutral subtitle color** (`#FFFFFFFF`) for narration VO; if original-audio dialogue also needs captions, differentiate cleanly with **at most 1 restrained accent** (e.g., soft warm tint `#FFE082FF` or speaker tag) and never stack VO + original captions simultaneously on top of each other.
  - When source footage already contains burned-in bottom subtitles, place narration captions in a clean upper-lower band or 3-Zone bottom band—never collide on top of burned-in source text.
- **Safe Zones (`9:16`)**: Top header below `12%`, captions above `18%` from bottom and left of rightmost `12%`, max `1–2` lines with `>= 4.5:1` contrast (dark pill `#000000A6` or `2–3 px` stroke).

---

## 6. Genre-Specific Anti-Patterns (Avoid)
- ❌ Wall-to-wall non-stop narration ("念经式解说") with zero original-audio breathing room.
- ❌ Letting loud source dialogue clash underneath narration VO so neither voice is intelligible.
- ❌ Run-on narration sentences that force 3–4 line subtitle blocks or flash faster than reading time (`chars/4.5 + 1.0 s`).
- ❌ Over-cropping cinematic widescreen footage (`> 1.8x`) into `9:16`, slicing characters' faces or burned-in source subtitles in half.
- ❌ Spamming meme SFX, shake flashes, or mismatched `.yafx` transitions on every beat.

---

## 7. Elastic Phase Skeleton & Event Checkpoints

Derive `[start, end) ms` timestamps from **complete narration clauses and intact original-audio moments**—never truncate a punchline or mid-word sentence to hit a fixed duration:

| Phase / Slot & Cardinality | Visual Cut Cadence | Duration Driver | Audio Mix & Framing Grammar |
|---|---|---|---|
| **Cold Hook** (`1` high-impact beat) | `2–4 s` | Opening hook line or iconic cold diegetic clip | Immediate audio presence (no silent second 0–1); `1.0x` (or 3-Zone); hard cut |
| **Setup** (`1–2` VO beats) | `3–5 s` | 1–2 short punctuated premise clauses | VO hero; source audio ducked `-18` to `-24 dB` (or muted if dialogue clashes); subtle context label if needed |
| **Interleaved Spine** (`× N` cycles: `2–3` VO beats → `1` Original-Audio Peak) | `2.5–6 s` (VO) / `2–5 s` (Peak) | Complete VO clauses + intact diegetic lines with speech padding | Smooth `150–250 ms` handoff between ducked VO bed and unity-level original peak; `150–300 ms` L-cut into dialogue peaks |
| **Climax & Verdict** (`1` peak + `1` closing VO beat) | Final peak + `500–800 ms` tail | Un-interrupted payoff clip + closing one-liner + CTA reading hold | Peak plays clean at unity → VO lands final verdict → smooth BGM tail fade |

**Representative Checkpoints (1 Overview Sheet + 1–3 Frames)**:
1. **Cold hook & framing frame** — `scale <= 1.8x` aspect integrity (3-Zone if widescreen-in-`9:16`) and zero collision with burned-in source subtitles.
2. **Mid-spine VO caption frame** — 1–2 line balanced wrap, `>= 4.5:1` contrast, and clear visual match to the spoken narration.
3. **Original-audio peak / closing verdict frame** — Clean visual focus during un-narrated payoff and safe-zone compliance for the closing CTA.
