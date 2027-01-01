# Pre-Edit Director Funnel, Shot Pacing & Standardized Edit Script SOP

Match planning depth to scale, screen clips in **text/ASR before heavy image sampling**, and never dump raw clips in `001 → 020` filename order *(unless chronological clean assembly was requested)*.

---

## 1. Track Routing & End-to-End Editorial SOP

- **Fast-Path (`<= 3` clips AND `<= 3 min` raw duration AND explicit intent)**: Check metadata/audio/speech boundaries, write a **5–8 line Mini Edit Plan**, build `draft.json`, verify 1–2 frames, stop at preview.
- **Full Director SOP (`> 3` clips OR `> 3 min` raw duration OR open-ended creative edit)**: Execute Steps `0–7`:

0. **Benchmark Reference *(Optional)***: Deconstruct 1–2 references across **ASL & variance**, **shot-scale mix**, **hook/act proportions**, and **voice/ambient/BGM balance** (learn rhythm; never copy assets).
1. **Text/ASR-First Footage Audit**:
   - **L0 Scan + Intent Gate**: Batch-scan duration, orientation, FPS, color/Log/HDR, `integrated_lufs`, silence/speech, and sibling subtitles/LUTs/BGM; drop `< 1.5 s` misfires. On music edits, run `audio-inspect --beats` on BGM (BPM, beats, drops). On long/multi-shot footage or screencasts, run `video-inspect --detect-scenes` (`scenes`, `static_ranges`, `black_frames`). **Never ask inspectable facts before L0.** Post-L0 (pre-L1): skip L1 for music-only montages, or ask **once (`<= 4` concise questions)** if deliverable, aspect/duration tier, or missing Log LUT is underspecified *(unscripted vlogs: transcribe first and propose 1 storyline)*.
   - **L1 Word-Level Transcript**: Reuse `.srt`/`.vtt`/`.ass`/`.asr.json`; else extract `16 kHz` mono WAV and transcribe with the multimodal LLM into word-level `.asr.json` (`<= 5 min` silence-aligned chunks for clips `> 5 min`; parallel subagents for `> 10 min`). Prune cues, ramblings, and duplicate NG takes in text first.
   - **L2 Targeted Visual Sampling**: Contact sheets **only on shortlisted clips**—prefer `--contact-sheet auto --by-scene` (never 30+ sheets upfront; on single-take clips `> 3 min`, sample `1–2` frames at segment starts). Grade roles (`Hero/Anchor`, `A-Roll Spine`, `B-Roll`, `Bridge`, `Reject`); flag conflicts early.
2. **Theme & Thesis**: Distill user prompt + footage evidence into a **1-sentence Core Thesis (Logline)**.
3. **Tone Direction**: Lock 4 axes: **(a) Emotional voice**, **(b) Color/exposure mood**, **(c) Typography restraint**, **(d) Sonic driver** (voice vs. room tone vs. music).
4. **Curation & Casting**: **Usable != worthy.** Cast **3–5 Anchor Shots** (*Hook*, *Turn/Climax*, *Payoff*), vary scales (`Wide → Medium → Close-Up`), enforce active compression.
5. **Storyline Construction**: Break chronology when dramatic order is stronger *(or keep chronology if requested)*. Build **3–5 acts** passing the **un-shuffleable causality test**; **group same-scene/lighting/outfit clips into `2–4` shot units (`3–20 s`)**—no `A → B → A` ping-pong without callback intent.
6. **Pacing & Rhythm**: Shape energy wave (fast clusters vs. breathing/reading holds, J/L-cuts, 2-state BGM, 1–2 cohesive transitions); anchor music cuts/drops to L0 beats, then write the **Edit Script** (§6).
7. **Build, Inspect & Preview Stop**: Validate `draft.json`, run `video-inspect` (1 overview sheet + `1–3` full-res frames vs. `aesthetic-guardrails.md`) and `audio-inspect` (`--waveform` + `audio at` for track/mix balance, `LRA`, silent gaps), then **stop at interactive preview (never auto-export unless asked)**.

### 1.5 Beyond Fixed Templates: Priority Hierarchy & Non-Template Modes

Templates (`templates/*.md`) are **optional presets, never a closed cage**. Enforce this **3-Tier Priority Law**:
- **Tier 1 — Physical & Aesthetic Invariants *(Always Enforced)***: `aesthetic-guardrails.md` (`scale <= 1.8x`, 3-Zone/diptych, Log/HDR conversion, `>= 4.5:1` safe-zone typography, zero fabrication), speech padding + `15–30 ms` fades, Veto Gates, Review Deck preview stop.
- **Tier 2 — Director Funnel *(Yields to Explicit User Structure)***: L0/L1 hygiene always applies; creative restructuring (act re-ordering, hyper-hooks, titles, BGM) **yields immediately** to user structure/tone.
- **Tier 3 — Industry Templates *(Load Only on Clean Match)***: When unmatched or rejected, **skip `templates/*.md`** and route to 1 of 4 modes:

| Mode | When to Use | Execution Rules |
| :--- | :--- | :--- |
| **1. Template-Free / Chronological / User Script** | User rejects templates (*"别套模板"*), asks for chronological rough cut (*"顺剪留档"*), or supplies a script | Keep chronology/script; prune only `< 1.5 s` misfires, cues, wobble, dead air, NG takes; enforce Tier 1; skip forced hooks/titles/BGM. |
| **2. Unmatched Genre (4-Axis First-Principles)** | 2-person interview/podcast, wedding/concert/ceremony, dance/music performance, sports/gaming, micro-doc, family archive | Derive from **(a) Primary Driver** (dialogue/reaction vs. intact performance—*never cut mid-phrase/mid-move*—vs. chronology vs. music), **(b) Pause Semantics** (keep `500–1500 ms` pauses/laughter/applause), **(c) Coverage** (multi-angle/reaction holds over punch-ins), **(d) Sonic Hierarchy** (default `no BGM` over live performance/interviews). *Ambiguous*: deliver best fit to Review Deck with 1-line note; ask (`<= 3` lines) only when 2 incompatible deliverables are equally plausible. |
| **3. Hybrid / Multi-Mode** | Vlog + screencast demo, Interview + promo | Load **1 primary spine template** for canvas/color/palette/audio; apply secondary rules (`>= 1080p` UI + `2x–4x` wait speed-up) **only inside the bounded chapter**. |
| **4. Reference-Video Driven** | User provides reference video | Run Step `0` (`probe` + `audio analyze` + sheet); let measured ASL/variance, act proportions, cadence, and voice/foley/BGM ratio override template timings under Tier 1. |

---

## 2. Footage Audit, Hygiene Triage & Active Curation

1. **Head/Tail Cues**: Flag spoken cues in first/last `3.0 s` (*"开始了"*, *"录了"*, *"好了"*, *"rolling"*, *"cut"*) as skip zones unless humorous.
2. **Camera Settle vs. Alive Motion**: Trim `0.5–1.5 s` raise/AF wobble, `> 1.5 s` tail drag, whip-blur, misfires; keep purposeful handheld tracking/walking energy.
3. **Retake Dedup & Compression**: For `> 60%` transcript overlap, keep **only the cleanest final take** (`8:1`–`15:1` compression is normal).
4. **Single Silent B-Roll Ceilings** *(never dump 15–25 s uncut)*: **Tight/Fast** `1.5–3.5 s` · **Standard** `4.0–7.0 s` · **Atmospheric** `8.0–10.0 s` *(hard cap, motion/music-justified)*.
5. **Low-Energy Audio Sanity**: Cross-check transcripts against `< -35` to `-40 dB` energy to avoid phantom speech from wind/BGM/noise.

---

## 3. Storyline Spine, Attention Architecture & Energy Wave

| Phase | Weight | Role & Practical Rules |
| :--- | :--- | :--- |
| **Hook / Cold Open** | **`1.5–3.0 s`** *(short)* / **`4–8 s`** *(long)* | Theme/Tone + specificity; **sound in sec 0–1** (voice/foley/music—never dead silence) + sharpest action/claim; skip *"大家好，今天…"* filler. |
| **Body Acts & Wave** | **`75%–85%`** *(2–5 acts)* | Alternate tight clusters with breathing/reading holds (`words/3 + 1.0 s`). Refresh visuals every `2–5 s` (shorts) or `4–8 s` (narrative). |
| **Payoff / CTA** | **`3–8 s`** *(~10%)* | Callback/closure or safe-zone CTA. **3-step audio resolve**: end BGM on phrase → linger room tone `0.8–1.0 s` → hold `0.5 s` after final word. |

---

## 4. Cut Grammar & Shot Progression

- **Hard Cut (85%+)** & **Priority**: **Speech & physical action completion > musical beat**—align act borders to musical phrases rather than slicing unfinished motion.
- **Jump-Cut Coverage**: Cover with B-roll L-cuts or center punch-ins (`1.10x–1.18x`); alternate `Wide → Medium → Close-up`.
- **J/L-Cuts (`300–1200 ms`)**: Lead incoming audio (**J-cut**) or trail speech over B-roll (**L-cut**).
- **Cohesive Transitions**: `180–350 ms` kinetic, `300–500 ms` spatial wipe, `450–800 ms` optical dissolve; max `1–2` styles; clear titles first; verify handles.

---

## 5. Speech Boundary Integrity, Clip Leveling & Section BGM Mixing

- **Zero Mid-Utterance Truncation**: Never round spoken cuts to whole seconds; enclose full clauses; split around mid-sentence stumbles; read back concatenated transcript.
- **Unified Breath Padding**: **Waveform/Silence** **`40–80 ms`** · **Word-ASR** **`80–120 ms` pre** (protects *"不"/"我"/"你"*) and **`150–220 ms` post** unless J/L-bridged.
- **Micro-Fades & Pauses**: **`15–30 ms`** fade-in/out per splice. Trim `> 300–400 ms` silences in talking-head/tutorials; keep `500–1200 ms` pauses in vlogs/docs.
- **Beat & SFX Timing**: Anchor hero cuts **`0–50 ms` ahead** of beats/drops (`0.6–1.5 s`/shot, `>= 0.45 s` floor). Start `whoosh/swell` (`-18` to `-24 dB`, linear `0.06–0.12`) **`~150 ms` early**; land `pop/tick` at **`+0–50 ms`**. Mute noisy B-roll.
- **Clip LUFS Leveling**: `volume = 10 ^ ((target_lufs - measured_lufs) / 20)` (e.g., toward `-16 LUFS`).
- **2-State Section BGM Envelope** (`300 ms` pre-duck, `600 ms` recovery, bridge pauses **`< 0.8 s`**):
  1. **Dialogue / Active Foley**: **`-20` to `-26 dB`** (linear **`0.05–0.10`**; `0.15–0.22` under tactile foley).
  2. **Pure Visual / Montage**: **`-3` to `-8 dB`** (linear **`0.40–0.70`**).
  - Master-normalize once to **`-14 LUFS`** (`-16 LUFS` podcasts/lectures) on export. Specify BGM as **`Genre · Mood · Instruments · BPM`** (`BPM delta < 20`).

---

## 6. Standard Edit Script Format *(Full Director SOP)*

```markdown
## Edit Script: <Title>
### 1. Deliverable Spec
- **Genre & Mode**: <Template | First-Principles (`<genre>`) | Chronological | Hybrid>
- **Canvas / FPS / Preset**: `<W>x<H>`, `<fps>` fps, `<workflow / preset>`, `<LUFS>`
- **Duration & Compression**: `~<sec>s` from `~<raw>s` (`<kept>/<total>`, `<ratio>:1`)
- **Audit & Conflicts**: <Skipped retakes/cues, 3-Zone/diptych, tone clash, handle limits>

### 2. Brief, Storyline & Pacing
- **Thesis**: <1-sentence logline> · **Tone**: <voice · color · type · sonic>
- **Anchors & Exclusions**: <Hook / Turn / Payoff + dropped clips>
- **Acts (3–5 Un-Shuffleable)**: `Act 1` → `Act 2` → `Act 3`
- **Pacing Wave**: <clusters vs. holds, J/L-cuts, 2-state BGM, transitions>

### 3. Shot List
| # | Act | Timeline `[start, end)` ms | Asset | `in` ms | Speed | Scale/Framing | Beat | Transition & Handle |
|---|---|---|---|---|---|---|---|---|
| 1 | Act 1 | `0–<t1>` | `hook.mp4` | `1200` | `1.0x` | `1.0` (3-Zone) | Hook | Hard cut |
| 2 | Act 2 | `<t1>–<t2>` | `body.mp4` | `4000` | `1.0x` | `1.12` punch-in | Beat 1 (L-cut) | `effects/<id>` 400ms (≥200ms) |

### 4. Audio & Subtitles
- **Dialogue**: <LUFS gain, breath (`40–80ms` / `80–120ms` & `150–220ms`), `20ms` fades, `.asr.json`/`.srt`>
- **BGM**: <`Genre · Mood · Instruments · BPM`, `0.05–0.10` speech / `0.40–0.70` montage, muted B-roll>

### 5. Overlays & Effects
- **Palette/Layout**: `#FFFFFFFF`, Accent `#<HEX>` (≤1), Pill `#000000AA`, `2–3` grid anchors, `(chars/4.5+1.0s)` hold
- **Effects**: <plaintext dirs in `assets{}`; max 1 focal effect/moment>

### 6. Visual Checkpoints (1 Overview Sheet + 1–3 Frames)
1. **`<ms>` (Hook/Title)** — Safe-zone, `>= 4.5:1` contrast, face clearance
2. **`<ms>` (Mixed-Aspect/Zoom)** — 3-Zone/diptych or `scale <= 1.8x` sharpness
3. **`<ms>` (Densest Caption/Callout & Grade)** — Balanced wrap, zero UI clash, Log/HDR conversion
```
