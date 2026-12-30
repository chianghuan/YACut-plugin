# Pre-Edit Director Funnel, Shot Pacing & Standardized Edit Script SOP

Great editing starts **before** the timeline. Match planning depth to project scale, screen clips in **text/ASR before heavy image sampling**, and never blindly dump uncurated raw clips onto a timeline in `001 → 020` filename order *(unless the user explicitly requested chronological clean assembly after hygiene pruning)*.

---

## 1. Track Routing & End-to-End Editorial SOP

- **Fast-Path (`<= 3` source clips AND `<= 3 min` total raw duration AND explicit edit intent)**: Skip full act/theme essays; still check metadata/audio/speech boundaries, write a **5–8 line Mini Edit Plan**, author the timeline, verify 1–2 representative frames, and deliver to preview.
- **Full Director SOP (`> 3` clips OR `> 3 min` total raw duration OR open-ended creative montage/vlog/promo)**: Walk through Steps `1–7` below:

0. **Benchmark Reference Style *(Optional)***: Deconstruct 1–2 references across **ASL & variance**, **shot-scale mix**, **hook & act proportions**, and **voice / ambient / BGM balance** (learn rhythm; never copy assets).
1. **Text/ASR-First Footage Audit (先文本/ASR 初筛，后按需看图)**:
   - **L0 Metadata, Audio & Rhythm Scan (`audio-inspect` + `video-inspect`) + Post-L0 Intent Gate**: Batch-scan all files for duration, orientation, FPS, color/Log/HDR, loudness (`integrated_lufs`), silence/speech windows, and sibling subtitle/LUT/BGM files; drop `< 1.5 s` misfires immediately. For **beat-synced or music-driven edits** (vertical montage, brand promo, highlight reel), also run `audio-inspect` (`--beats`) on the BGM/music track in L0 for **BPM, beat timestamps, and energy drops** so cut choreography anchors to real musical landmarks instead of guessed intervals. For long or multi-shot raw footage / screencasts, pre-screen with `video-inspect` (`--detect-scenes`) to surface shot boundaries (`scenes`), idle stretches (`static_ranges`), and dead `black_frames` before heavy frame sampling. **Never ask inspectable technical facts before L0.** Right after L0—and *before* running expensive L1 transcription—skip L1 altogether if the user asked for a music-only montage, or ask **once (`<= 4` concise questions)** if top-level deliverables (single film vs. multiple clips, `16:9` vs. `9:16` & duration tier, or Log footage missing a LUT) are underspecified *(exception: for unscripted vlogs, transcribe first and propose 1 storyline without interrogating plot)*.
   - **L1 Word-Level Transcript First (`audio-inspect`)**: Reuse existing external subtitle files (`.srt`/`.vtt`/`.ass`/ASR `.json`) if present; otherwise extract `16 kHz` mono audio on speech-bearing clips and transcribe **directly with the multimodal LLM itself** into a word-level subtitle file (`segments[].words[{word, start_ms, end_ms}]`). For clips `> 5 min`, transcribe in explicit `<= 5 min` silence-aligned windows (and isolate `> 10 min` multi-clip transcription in parallel subagents when supported) to prevent silent window/output truncation. Prune recording cues, off-topic ramblings, and duplicate NG takes *in text* first.
   - **L2 Targeted Visual Sampling & Role Grading (`video-inspect`)**: Generate contact sheets **only for shortlisted candidate clips**—prefer **`--contact-sheet auto --by-scene`** on multi-shot clips so every detected scene gets a clean representative cell instead of blind fixed-interval grids (never flood context with 30+ sheets upfront; on single-take clips `> 3 min`, also sample `1–2` targeted single frames at shortlisted L1 segment starts to catch mid-clip scene or posture shifts). Tag visual action/emotion, grade roles (**`Hero / Anchor`**, **`A-Roll Spine`**, **`B-Roll Proof/Atmosphere`**, **`Bridge`**, **`Reject`**), and flag conflicts early.
2. **Theme & Thesis Inference (主题推测)**: Distill user prompt + strongest footage evidence into a **1-sentence Core Thesis (Logline)** and viewer takeaway.
3. **Tone & Aesthetic Direction (确定调性)**: Separate **Genre** (template choice) from **Tone** across four axes: **(a) Emotional voice**, **(b) Color/exposure mood**, **(c) Typography restraint**, and **(d) Sonic driver** (voice vs. room tone vs. music).
4. **Footage Curation & Casting (素材选择)**: **Usable != worthy of screen time.** Cast **3–5 Anchor Shots** (*Hook*, *Turn / Climax*, *Payoff*), pair complementary shot scales (`Wide → Medium → Close-Up`), and actively discard redundant or off-theme clips under an explicit compression ratio.
5. **Storyline Construction (定故事线)**: Break capture chronology when dramatic order is stronger *(or preserve forward chronology when the user requests chronological clean assembly / archival order)*. For creative narratives, organize into **3–5 acts** that pass the **un-shuffleable causality test** (if shuffling acts doesn't weaken the film, it is still a clip dump), and **aggregate same-scene/lighting/outfit clips into `2–4` shot units (`3–20 s`)**—never ping-pong `Scene A → Scene B → Scene A` without explicit callback intent.
6. **Pacing & Rhythm Choreography (定节奏编排)**: Shape the whole-film **energy & breathing wave** (acceleration clusters vs. calm reading/emotional holds, J/L-cuts, BGM section envelope, and 1–2 cohesive `.yafx` transitions). For music-driven edits, anchor hero cuts, beat-drop clusters, and act transitions directly to the **measured beat timestamps and energy drops** from Step 1 rather than estimating fixed intervals, *then* compile the **Edit Script** (Section 6).
7. **Timeline Build, Representative Frame & Audio Mix Check, and Preview Stop**: Build the timeline, validate, run **`video-inspect`** on 1 overview sheet (`--contact-sheet auto --by-scene` on the draft) + `1–3` representative composition frames against `aesthetic-guardrails.md` (with `--safe-area`, `--show-bounds`, `--crop`, or `--onion` as needed), and run **`audio-inspect`** for **draft-level audio mix verification** (`--waveform` + `audio at` checking moment-level track/mix balance, loudness range `LRA`, and unintended mid-timeline silent gaps) before **delivering to interactive preview (never auto-export final media unless explicitly requested)**.

### 1.5 Beyond Fixed Templates: Priority Hierarchy & Non-Template Modes

Industry templates (`templates/*.md`) are **optional high-win-rate presets, never a closed 5-choice cage**. Enforce this strict **3-Tier Priority Law**:
- **Tier 1 — Physical & Aesthetic Invariants *(Always Enforced)***: `aesthetic-guardrails.md` (`scale <= 1.8x`, 3-Zone/diptych framing, Log/HDR color conversion, `>= 4.5:1` readable safe-zone typography, zero fabrication), speech-boundary padding + `15–30 ms` micro-fades, Step 6 Veto Gates, and Step 7 Review Deck preview stop. Never compromise these—blurry crops, clipped syllables, and washed-out Log are defects, not style.
- **Tier 2 — Director Funnel *(Yields to Explicit User Structure)***: L0/L1 hygiene pruning always helps, while creative restructuring (3–5 act re-ordering, `1.5–3 s` hyper-hooks, overlay titles, BGM beds) **yields immediately** whenever the user specifies a different structure or tone.
- **Tier 3 — Industry Templates *(Load Only on Clean Match; Never Force-Fit)***: When no template matches cleanly—or the user rejects templates—**do NOT load `templates/*.md`**; route to one of the four modes below:

1. **Template-Free / Chronological Clean Assembly / User Script (用户拒绝套路 / 顺剪粗剪 / 自带分镜)**:
   - *When*: User says *"别套模板 / 不要短视频套路"*, *"按拍摄顺序去废片顺剪"*, *"只要粗剪留档"*, or provides their own script / beat sheet.
   - *Execution*: Preserve capture chronology (or the user's exact script), prune only `< 1.5 s` misfires, start/stop cues, camera-settle wobble, dead air, and duplicate NG takes; keep Tier 1 audio/visual quality guardrails, and **skip** forced 3-act shuffling, artificial `1.5 s` hooks, unrequested title cards, and unrequested BGM.
2. **Unmatched Genre — 4-Axis First-Principles Derivation (未命中模板题材：双人访谈/播客、婚礼/演出/仪式纪实、舞蹈/乐器演奏、体育/游戏高光、微纪录片、家庭留念)**:
   - *Never shoehorn* (e.g., never chop a 2-person interview with `350 ms` `talking-head` cuts, and never slice choreography or live music into `0.8 s` `vertical-reel` beat flashes). Derive the edit grammar from 4 axes:
     - **(a) Primary Driver**: *Dialogue & human reaction* (interviews) vs. *Intact physical/musical performance* (dance, concerts, ceremonies, sports plays — **never cut mid-phrase or mid-move**) vs. *Real-time chronology* (archival/documentary) vs. *Music/mood*.
     - **(b) Pause & Breath Semantics**: Efficiency explainers prune `> 350 ms` pauses; interviews, ceremonies, and documentaries **preserve `500–1500 ms` thinking pauses, reaction beats, laughter, and applause**.
     - **(c) Coverage Grammar**: Favor multi-angle / reaction cutaways and calm holds over restless zoom punch-ins.
     - **(d) Sonic Hierarchy**: Live music, ceremony vows, and deep interviews default to **100% clean diegetic audio (`no BGM`)** or minimal transition underscoring—never lay wall-to-wall BGM over live performance or candid conversation.
   - *Ambiguous prompt default*: After L0/L1 audit, if one editorial direction clearly fits the footage, **deliver that first cut straight to Review Deck** with a 1-line note inviting adjustments; ask upfront (`<= 3` lines) **only** when two incompatible deliverables are equally plausible (e.g., *full chronological event record vs. 60 s highlight reel*).
3. **Hybrid / Multi-Mode Films (跨题材混合片，如“Vlog + 中段软件实操演示”或“访谈 + 产品短片”)**:
   - Load **1 primary spine template** governing overall canvas, color look, palette, and audio baseline; borrow secondary rules (e.g., `>= 1080p` UI legibility + `2x–4x` muted wait compression) **strictly inside the bounded chapter**.
4. **Reference-Video Driven (用户提供参考样片模仿节奏)**:
   - Run Step `0` (`probe` + `audio analyze` + contact sheet) on the reference video first; let its **measured ASL & variance, act proportions, shot-scale cadence, and voice/foley/BGM ratio** override default template timings while upholding Tier 1 guardrails.

---

## 2. Footage Audit, Hygiene Triage & Active Curation

1. **Head/Tail Recording Cues**: Flag spoken start/stop cues inside the first/final `3.0 s` (*"开始了"*, *"录了"*, *"好了"*, *"rolling"*, *"cut"*) as default skip zones unless candidly humorous.
2. **Camera Settle vs. Alive Handheld Motion**: Trim initial `0.5–1.5 s` camera-raise/autofocus wobble, `> 1.5 s` tail drag, aimless whip-blur, and pocket misfires—**preserve purposeful handheld energy** (tracking subjects, turning to react, walking cadence).
3. **Retake Deduplication & Active Curation**: Among segments with `> 60%` transcript overlap, keep **only the cleanest final delivery**. Exclude lukewarm or off-topic clips (`8:1`–`15:1` compression is normal for unscripted shoots).
4. **Single Silent B-Roll Ceilings**: Never dump raw 15–25 s silent clips uncut:
   | Pacing Mode | Single Silent B-Roll Ceiling | Typical Use Case |
   | :--- | :--- | :--- |
   | **Tight / Fast** | `1.5 – 3.5 s` | Vertical reels, cold-open highlight montages, energetic transitions |
   | **Standard** | `4.0 – 7.0 s` | Narrative vlog scenes, product B-roll cutaways, travel establishing shots |
   | **Atmospheric** | `8.0 – 10.0 s` *(hard cap)* | Quiet emotional holds, scenery breathers justified by motion or music |
5. **Low-Energy Audio Sanity Check**: Cross-check transcripts against audio energy (`< -35` to `-40 dB`) so wind, BGM, or room noise is never transcribed as phantom dialogue.

---

## 3. Storyline Spine, Attention Architecture & Energy Wave

Derive runtime organically from **curated content density, complete speech/action beats, and musical phrasing**:

| Phase | Structural Weight | Storyline & Pacing Role | Practical Rules |
| :--- | :--- | :--- | :--- |
| **Hook / Cold Open** | First **1.5–3.0 s** *(short)* or **4–8 s** *(long)* | Earn attention & establish Theme/Tone; pass the **specificity test** | Start with **sound in second 0–1** (voice, crisp foley, or music—never dead silence) and sharpest action/claim; skip *"大家好，今天…"* filler. |
| **Body Acts & Energy Wave** | Middle **75%–85%** *(2–5 acts)* | Advance storyline via **tension-and-release waves** | Alternate **acceleration zones** (tight cuts) with **breathing holds** (complete dialogue, `words/3 + 1.0 s` reading holds). Refresh visuals every `2–5 s` in shorts; allow `4–8 s` holds in narrative chapters. |
| **Payoff / CTA** | Final **3–8 s** *(or ~10% close)* | Land concrete closure or single clear CTA | Callback to opening image/question, candid truth, or safe-zone CTA. **3-step audio resolve**: end BGM on phrase → linger room tone `0.8–1.0 s` → hold `0.5 s` after final word. |

---

## 4. Cut Grammar & Shot Progression

- **Hard Cut (Default — 85%+ of most edits)** & **Cut-Priority Hierarchy**: **Speech completion & key physical action completion > musical beat**—align section borders to musical phrases rather than slicing unfinished actions to hit a drum beat.
- **Jump-Cut Coverage & Shot-Scale Variety**: Cover speech jump cuts with **B-roll L-cuts** or **subtle center punch-ins (`1.10x–1.18x`)**. Alternate **Wide → Medium → Close-up** to avoid jarring micro-jumps.
- **J-Cuts & L-Cuts (`300–1200 ms`)**: Let incoming voice/ambience lead picture (**J-cut**) or trailing speech continue over incoming B-roll (**L-cut**) to eliminate slideshow stiffness.
- **Cohesive `.yafx` Transitions**: When a cut needs a visual bridge beyond a hard cut, bind an external `.yafx` package (or generate one when shader tooling is available) matched to energy (`180–350 ms` kinetic, `300–500 ms` spatial wipe, `450–800 ms` optical dissolve). Keep 1–2 consistent styles, clear titles beforehand, and verify source handle margins.

---

## 5. Speech Boundary Integrity, Clip Leveling & Section BGM Mixing

### Speech Boundary Integrity & Unified Breath Margins
- **Zero Mid-Utterance Truncation, Mid-Sentence Split & Readback**: Never round spoken cuts to whole seconds. Enclose full semantic clauses; split into **two sequential clips** when cutting a mid-sentence filler/stumble; keep the final clean take on retakes, and read back the concatenated transcript for smooth grammar.
- **Unified Breath-Padding Rule (By Signal Source)**:
  - **Waveform / Silence-Edge Cuts**: Keep **`40–80 ms`** of natural breath padding around spoken phrases.
  - **Word-Level ASR Timestamp Cuts**: Pad **`80–120 ms` before** speech onset (protecting quiet leading syllables like *"不" / "我" / "你"*) and **`150–220 ms` after** speech end unless bridged via J/L-cut.
- **Micro-Fades & Pause Policy**: Add **`15–30 ms`** audio fade-in/out on every dialogue splice. Trim silences `> 300–400 ms` in talking-head/tutorials; preserve `500–1200 ms` emotional pauses in narrative vlogs/documentaries.

### Music Timing, Clip LUFS Leveling & Clean 2-State BGM Envelope
- **Beat & Micro-SFX Timing**: Analyze the music track first for BPM, beat timestamps, and energy drops; anchor hero cuts and act shifts **`0–50 ms` ahead** of measured transients/drops (`0.6–1.5 s`/shot in drops, `>= 0.45 s` floor) rather than guessing constant intervals. Start transitional `whoosh/swell` SFX (`-18` to `-24 dB`, linear `0.06–0.12`) **`~150 ms` early** and land discrete `pop/tick` accents at **`+0–50 ms`**. Mute noisy camera audio on pure B-roll.
- **Clip-Level Dialogue Leveling (Executable Formula)**: Match spoken clips recorded at different distances by adjusting clip linear `volume` from measured `integrated_lufs` toward a shared dialogue target (e.g., `-16 LUFS`): `volume = 10 ^ ((target_lufs - measured_lufs) / 20)`.
- **Section-Level 2-State BGM Envelope (No Rollercoaster Keyframe Spam)**:
  - Avoid writing dozens of per-word or 3-tier micro-ducking keyframes. Shape BGM with a **clean 2-state section envelope** (`300 ms` pre-duck, `600 ms` recovery, **bridging speech pauses `< 0.8 s`** without pumping):
    1. **Dialogue / Active Foley Sections**: Hold BGM steady at **`-20` to `-26 dB`** (linear `volume` **`0.05–0.10`**; or `0.15–0.22` under non-speech tactile foley chapters).
    2. **Pure Visual / Montage Sections**: Lift BGM cleanly to **`-3` to `-8 dB`** (linear `volume` **`0.40–0.70`**).
  - Normalize to **`-14 LUFS`** (`-16 LUFS` for podcasts/lectures) **once on the final master export preset**. Specify BGM intent as **`Genre · Mood · Instruments · Tempo (BPM)`** (`BPM delta < 20` across multi-track edits).

---

## 6. Standard Edit Script Format *(Full Director SOP)*

```markdown
## Edit Script: <Project Title>

### 1. Deliverable Spec
- **Genre & Mode**: <Talking-Head | 9:16 Vertical Reel | Vlog | Brand Promo | Tutorial & Screencast | First-Principles (`<custom genre>`) | Chronological Clean Assembly | Hybrid (`<spine + chapter>`)>
- **Canvas, FPS & Export Preset**: `<width>x<height>` (`9:16` / `16:9`), `<fps>` fps, `<workflow / preset>`, `<e.g., -14 LUFS>`
- **Derived Duration & Compression Ratio**: `~<seconds>s` from `~<raw_seconds>s` raw media (`<kept>/<total>` clips, `<ratio>:1`)
- **Audit & Asset Conflicts**: <Skipped retakes/cues, aspect 3-Zone/diptych framing, tone clash, or handle limits>

### 2. Creative Brief, Storyline & Pacing Wave
- **Theme / Core Thesis (1-Line Logline)**: <what this film is truly about & viewer takeaway>
- **Tone & Aesthetic Lock**: <emotional voice · color mood · typography restraint · sonic driver>
- **Curation & Casting Logic**: <Anchor shots (`Hook`, `Turn/Climax`, `Payoff`) + why redundant/off-theme clips were excluded>
- **Storyline Spine (3–5 Un-Shuffleable Acts)**: `Act 1 (<hook>)` → `Act 2 (<progression/turn>)` → `Act 3 (<payoff>)`
- **Pacing & Energy Curve**: <fast clusters vs. breathing/reading holds, J/L-cuts, 2-state BGM envelope, `.yafx` bridges>

### 3. Shot List & Timeline Table
| # | Act | Timeline `[start, end)` ms | Asset | Source `in` ms | Speed | Scale / Framing | Narrative / Visual Beat | Transition & Handle Check |
|---|---|---|---|---|---|---|---|---|
| 1 | Act 1 | `0 – <t1>` | `clip_hook.mp4` | `1200` | `1.0x` | `1.0` (3-Zone) | Hook anchor: strongest action/claim | Hard cut |
| 2 | Act 2 | `<t1> – <t2>` | `clip_body.mp4` | `4000` | `1.0x` | `1.12` punch-in | Key beat 1 (L-cut from #1 audio) | `<external .yafx>` 400ms (≥200ms handle) |

### 4. Audio & Word-Level Subtitle Plan
- **Dialogue & Subtitles**: <LUFS gain leveling, breath margins (`40–80ms` waveform / `80–120ms` & `150–220ms` word-ASR), `20ms` fades, `.asr.json`/`.srt` binding>
- **BGM & Ambient**: <BGM brief (`Genre · Mood · Instruments · BPM`), 2-state linear volume envelope (`0.05–0.10` speech / `0.40–0.70` montage), muted B-roll>

### 5. Overlays, Typography & `.yafx` Plan
- **Palette & Layout**: Primary `#FFFFFFFF`, Accent `#<HEX>` (max 1), Pill `#000000AA`, `2–3` grid anchors, `(chars/4.5 + 1.0s)` reading hold
- **Effects (`.yafx`)**: <external `.yafx` packages declared in `assets{}`; max 1 focal effect per moment>

### 6. Representative Visual Checkpoints (1 Overview Sheet + 1–3 Frames)
1. **`<ms>` (Hook & Title Composition)** — Safe-zone margins, `>= 4.5:1` contrast, and face/subject clearance
2. **`<ms>` (Mixed-Aspect / Zoomed Framing)** — 3-Zone/diptych or punch-in sharpness (`scale <= 1.8x`)
3. **`<ms>` (Densest 2-Line Subtitle / Callout & Color Grade)** — Balanced line wrap, zero UI obstruction, and clean Log/HDR conversion
```
