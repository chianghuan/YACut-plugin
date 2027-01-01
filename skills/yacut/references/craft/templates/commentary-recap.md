# Commentary / Recap & Highlight Mix (解说混剪)

For film/series recaps, game/esports breakdowns, launch summaries, and highlight essays where **punctuated voiceover alternates with un-narrated diegetic (original-audio) emotional peaks**.

## 1. Deliverable Spec
- **Canvas & FPS**: `16:9` (`1920x1080`) for Bilibili/YouTube; `9:16` (`1080x1920`, **3-Zone Framed Vertical Layout** for `16:9`/`2.39:1` sources) for Douyin/TikTok/Reels/Shorts. Match source FPS (`24/30 fps`; `60 fps` for gameplay/sports).
- **Duration & Loudness**: `~8–14` story beats (`45–90 s` shorts) or `3–8+ min` multi-act recaps. Target `-14 LUFS` (short/web) or `-16 LUFS` (long-form essay).

## 2. Structure, Elastic Phase Skeleton & Interleaving
Derive `[start, end) ms` from complete narration clauses and intact original-audio moments:

| Phase & Cardinality | Cadence / Span | Editorial Goal, Mix & Framing Grammar |
| :--- | :--- | :--- |
| **Cold Hook (高能开场)** (`1` beat) | `~2–4 s` | Open on the sharpest reversal, punchline, or climax (crisp 1-line VO over action, or `1.5–3 s` cold diegetic line → VO twist). Sound on sec `0–1`; `1.0x` or 3-Zone; hard cut. |
| **Context Setup (背景速览)** (`1–2` VO beats) | `~10%–15%` · `3–5 s` | Establish who, where, and stakes in 1–2 short punctuated clauses over establishing/character B-roll. VO hero; source ducked `-18` to `-24 dB` (or muted if dialogue clashes). |
| **Interleaved Spine (解说+原声交替)** (`× N`: `2–3` VO → `1` Peak) | `~70%–80%` · `2.5–6 s` VO / `2–5 s` Peak | **Never narrate wall-to-wall.** Alternate compressed VO analysis (`65%–75%`) with **Original-Audio Peaks (`25%–35%`, zero VO)** for iconic lines, crowd roars, comedy, or gameplay hits. Use `150–250 ms` volume ramps and `150–300 ms` L-cut handoffs into dialogue peaks. |
| **Climax & Payoff (高潮收束)** (`1` peak + `1` closer) | Peak + `500–800 ms` tail | Let the decisive original-audio payoff land at unity uninterrupted, then close with one sharp verdict/callback + single CTA hold and smooth BGM fade. |

## 3. Cut Grammar, Scene Mining & Graphics
- **Clause & Peak Discipline**: Split VO into tight clauses (`8–14` Chinese chars / `10–16` Latin words) for clean 1–2 line captions. Insert `>= 1` un-narrated diegetic peak every `2–3` VO beats; keep original lines intact with breath padding.
- **Visual Alignment**: Cut on clause boundaries or motion peaks (`2.5–6 s` ASL; `1.5–3 s` in montage escalations). Pre-screen long footage with `video-inspect` (`--detect-scenes` + `--contact-sheet auto --by-scene`) to spot climaxes fast. Match visuals to spoken commentary—never pad with unrelated shots or frozen last frames.
- **Transitions & Skia Callouts**: **90%+ clean hard cuts** (`150–300 ms` `.yafx` only across major chapters/flashbacks). Cap procedural Skia/vector callout badges (`type: "graphic"`, e.g. character/score/year tag) at `1–2` clarifying moments.

## 4. Three-Layer Audio Mixing
1. **Narration VO (Hero on VO beats)**: `-14` to `-16 LUFS`, `15–30 ms` splice micro-fades.
2. **Source Original Audio (Two-State Bed)**: Duck to **`-18` to `-24 dB`** under VO (or `has_audio: false` if source speech clashes; keep clean non-competing SFX/ambience only). On Original-Audio Peaks, ramp over **`150–250 ms`** to **unity (`-14` to `-16 LUFS` matched to VO)** with no sudden jump.
3. **BGM Bed**: Restrained **`-24` to `-30 dB`** under VO, **`-22` to `-28 dB`** under original dialogue; dip or drop on heavy diegetic impact hits.

## 5. Two-Voice Subtitles, Burned-In Avoidance & Anti-Patterns
- **Layout & Subtitles**: Default widescreen-in-`9:16` to 3-Zone Framing so faces, HUDs, and source text stay intact. Use 1 neutral color (`#FFFFFFFF`) for VO and at most 1 restrained accent (e.g. `#FFE082FF` or speaker tag) for original dialogue—never stack both simultaneously.
- **Burned-In Text**: If footage already has burned-in bottom subtitles, place VO captions in a clean upper-lower band or 3-Zone bottom band inside `9:16` safe zones—zero overlap.
- **Avoid**: Wall-to-wall narration ("念经式解说"); loud source speech clashing under VO; 3–4 line run-on subtitle walls or collisions with burned-in text; meme SFX/shake/transition spam.

## 6. Verification Checkpoints
1. **Hook & framing**: `scale <= 1.8x`, 3-Zone balance (if widescreen-in-`9:16`), zero collision with burned-in source subtitles.
2. **Mid-spine VO caption**: 1–2 line wrap, `>= 4.5:1` contrast, exact visual match to narration.
3. **Diegetic peak & verdict**: `video-inspect --safe-area` clearance plus `audio-inspect` (`--waveform` + `audio at`) verifying clean 3-layer ducking handoffs to unity-level peaks.
