# Industry Template: Commentary / Recap & Highlight Mix (解说混剪)

Best for film/series recaps, game/esports breakdowns, launch-event summaries, news/product commentary, and highlight essays where **tight voiceover narrative alternates with un-narrated diegetic (original-audio) emotional peaks**.

> Inherits Tier-1 guardrails from [aesthetic-guardrails.md](../aesthetic-guardrails.md) (`scale <= 1.8x`, 3-Zone framing, `>= 4.5:1` contrast, safe zones, reading holds) and [pacing-and-storyboard.md](../pacing-and-storyboard.md) (speech breath margins & splice micro-fades).

---

## 1. Deliverable Spec
- **Aspect Ratio**: `16:9` (`1920x1080`) for Bilibili / YouTube; `9:16` (`1080x1920`) for Douyin / TikTok / Reels / Shorts (use **3-Zone Framed Vertical Layout** for widescreen `16:9` / `2.39:1` sources).
- **FPS**: Match source (`24 / 30 fps` standard; `60 fps` for gameplay/sports).
- **Duration & Loudness**: Driven by story-beat count (`~8–14` beats for `45–90 s` shorts; `3–8+ min` for multi-act recaps). Target `-14 LUFS` (short-form/web) or `-16 LUFS` (long-form essay).

---

## 2. Structure & Pacing Breakdown

| Section | Structural Span | Editorial Goal & Execution |
| :--- | :--- | :--- |
| **Cold Hook (悬念/高能开场)** | First `1` beat (`~2–4 s`) | Open on the sharpest reversal, punchline, or climax (crisp 1-line hook VO over action, or `1.5–3 s` cold diegetic line → sharp VO twist). |
| **Context Setup (背景速览)** | `1–2` tight VO beats (`~10%–15%`) | Establish who, where, and stakes in 1–2 short punctuated sentences over establishing/character shots. |
| **Alternating Narrative Spine (解说 + 原声交替主体)** | `× N` interleaved units (`~70%–80%`, `3–8 s`/beat) | **Never narrate wall-to-wall.** Alternate **Voiceover Beats** (rapid plot/analysis compression) with **Original-Audio Breathing Peaks** (`2–5 s` of *zero VO* letting iconic dialogue, crowd roars, comedic timing, or gameplay impact play cleanly). |
| **Climax & Payoff (高潮与收束)** | Final peak + `1` closer (`+ 500–800 ms` tail) | Let the decisive original-audio payoff land uninterrupted, then close with one sharp verdict/callback + single CTA. |

---

## 3. Cut Grammar & Narration–Original Audio Interleaving
- **Hybrid Beat Discipline (`65%–75%` VO / `25%–35%` Original-Audio Peaks)**:
  - **Voiceover Beats**: Split narration into **short, punctuated clauses** (`8–14` Chinese chars / `10–16` Latin words) so captions wrap cleanly on 1–2 lines.
  - **Original-Audio Peaks (`VO silent`)**: Insert at least **1 un-narrated diegetic peak every `2–3` narration beats** for emotional turns, punchlines, key quotes, boss kills, or sound-design hits. Keep original lines intact with standard breath padding (`pacing-and-storyboard.md` §5).
- **Visual-to-Word Alignment & Scene Mining**:
  - Cut footage on **clause boundaries or motion peaks** (`2.5–6 s` ASL; `1.5–3 s` in montage escalations). On long source footage, pre-screen with **`video-inspect` (`--detect-scenes` + `--contact-sheet auto --by-scene`)** to locate visual climaxes and clean scene cuts rapidly.
  - Match on-screen action to what VO describes (never pad long sentences with unrelated footage or frozen last frames). Use **`150–300 ms` L-cuts** when handing off from VO into an original-audio dialogue peak.
- **Transitions & Graphics**: **90%+ clean hard cuts** (`150–300 ms` `.yafx` only across major chapters/flashbacks). Cap procedural vector badges (`type: "graphic"`, e.g., character/score/year tag) at `1–2` clarifying moments.

---

## 4. Audio & Mixing Discipline (Three-Layer Ducking)
- **Layer 1 — Narration VO (Hero during VO beats)**: `-14` to `-16 LUFS` with `15–30 ms` splice micro-fades.
- **Layer 2 — Source Original Audio (Dynamic Two-State Bed)**:
  - **Under VO beats**: Duck source audio to **`-18` to `-24 dB`** (or mute `has_audio: false` when source speech clashes with narration; retain clean ambient/action SFX only if non-competing).
  - **During Original-Audio Peaks**: Ramp smoothly (`150–250 ms`) to **full unity (`-14` to `-16 LUFS` matched to VO)**—no sudden volume drop or blast on handoff.
- **Layer 3 — BGM Bed**: Restrained (`-24` to `-30 dB` under VO; `-22` to `-28 dB` under original dialogue), ducking or dropping briefly on heavy diegetic impact beats.

---

## 5. Visual Layout, Two-Voice Subtitles & Burned-In Avoidance
- **Widescreen in `9:16`**: Default to **3-Zone Framed Vertical Layout** so faces, HUDs, and source subtitles aren't sliced off.
- **Two-Voice Caption Clarity**: Use **1 neutral color** (`#FFFFFFFF`) for VO; if original dialogue also needs captions, use **at most 1 restrained accent** (e.g., `#FFE082FF` or speaker tag) and never stack VO + original captions simultaneously.
- **Burned-In Source Subtitles**: When source footage already has burned-in bottom subtitles, place narration captions in a clean upper-lower band or 3-Zone bottom band—**never collide on top of burned-in text**. Enforce `9:16` safe margins (`aesthetic-guardrails.md` §3).

---

## 6. Genre-Specific Anti-Patterns (Avoid)
- ❌ Wall-to-wall non-stop narration ("念经式解说") with zero original-audio breathing room.
- ❌ Letting loud source dialogue clash underneath narration VO so neither voice is intelligible.
- ❌ Run-on narration forcing 3–4 line subtitle blocks or colliding with burned-in source subtitles.
- ❌ Spamming meme SFX, shake flashes, or mismatched `.yafx` transitions on every beat.

---

## 7. Elastic Phase Skeleton & Event Checkpoints

Derive `[start, end) ms` from **complete narration clauses and intact original-audio moments**:

| Phase / Slot & Cardinality | Visual Cadence | Duration Driver | Audio Mix & Framing Grammar |
|---|---|---|---|
| **Cold Hook** (`1` high-impact beat) | `2–4 s` | Opening hook line or cold diegetic clip | Sound on sec `0–1`; `1.0x` (or 3-Zone); hard cut |
| **Setup** (`1–2` VO beats) | `3–5 s` | 1–2 punctuated premise clauses | VO hero; source ducked `-18` to `-24 dB` (or muted if dialogue clashes) |
| **Interleaved Spine** (`× N`: `2–3` VO → `1` Peak) | `2.5–6 s` (VO) / `2–5 s` (Peak) | Complete VO clauses + intact diegetic lines | `150–250 ms` ramp between ducked bed and unity peak; `150–300 ms` L-cut into dialogue peaks |
| **Climax & Verdict** (`1` peak + `1` closer) | Peak + `500–800 ms` tail | Uninterrupted payoff + closing one-liner + CTA hold | Peak at unity → VO verdict → smooth BGM tail fade |

**Representative Checkpoints (1 Overview Sheet + 1–3 Frames)**:
1. **Cold hook & framing** — `scale <= 1.8x` (3-Zone if widescreen-in-`9:16`) and zero collision with burned-in source subtitles.
2. **Mid-spine VO caption** — 1–2 line wrap, `>= 4.5:1` contrast, and visual match to spoken narration.
3. **Original-audio peak & closing verdict** — Safe-zone compliance (`video-inspect --safe-area`) and `audio-inspect` (`--waveform` + `audio at`) verifying clean 3-layer ducking handoffs between VO and unity-level original peaks.
