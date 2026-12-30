# Industry Template: Narrative Vlog (Vlog 叙事)

Best for travel stories, daily life, studio/behind-the-scenes diaries, and documentary-style creator videos where **story, atmosphere, emotional pacing, and natural audio** matter more than rapid-fire cuts.

> Inherits Tier-1 guardrails from [aesthetic-guardrails.md](../aesthetic-guardrails.md) (`scale <= 1.8x`, 3-Zone/diptych framing, Log/HDR conversion, safe zones, zero fabrication) and [pacing-and-storyboard.md](../pacing-and-storyboard.md) (speech breath margins, LUFS leveling, 2-state BGM envelope).

---

## 1. Deliverable Spec
- **Aspect Ratio**: `16:9` (`1920x1080` / `3840x2160`) default; `9:16` (`1080x1920`) for vertical mini-vlogs (3-Zone Framing for landscape clips).
- **FPS**: `24` or `30 fps` (preserve native cinematic cadence).
- **Duration & Loudness**: Organic from curated story chapters & `8:1–15:1` compression (`1–3 min` mini-vlog; `5–15 min` story vlog). Target `-14 LUFS`.

---

## 2. Sub-Genre Calibration & Unscripted Story Discovery

### Dominant Sub-Genre Rule (User Intent Overrides Clip Counts)
Pick **one dominant sub-genre** for the film's rhythm; borrow faster/slower pacing only inside a bounded chapter (`<= 30 s`):
- **Travel (旅行)**: *Expectation vs. reality*, weather/road shifts, people met—not sterile landmark checklists.
- **Hiking / Outdoor (徒步户外)**: Keep the physical struggle (breathing, footsteps, changing sky, remaining distance)—not just summit postcards.
- **Daily / Workday (日常 / 打工人)**: Time passing (`07:20` → `12:30` → `21:40`), tactile details, 1–2 honest human remarks—not productivity flexing.
- **Cooking / Craft (下厨 / 手作)**: Hands, heat, sizzle/chop foley, and who shares the result—not a dry recipe manual.
- **Companion / Family / Pets (陪伴)**: Let complete spoken exchanges, reactions, and imperfect laughter play out unhurriedly.

### Proactive Story Discovery *(Unscripted Footage — No Interrogation Loop)*
1. **Lead With an Evidence-Backed Proposal**: Complete L0/L1 audio + word-ASR triage via **`audio-inspect`** and pre-screen multi-shot/long clips via **`video-inspect` (`--detect-scenes` + `--contact-sheet auto --by-scene`)** to spot chapters, `static_ranges`, and `black_frames`, then **propose 1 storyline + Turn / Emotional Hold directly** (or deliver the initial cut straight to preview with a 1-line note inviting overrides). Ask upfront **only** when a long repeated silent scene is completely ambiguous and critical to keep/drop.
2. **Zero Fabrication**: Side notes on silent shots (`<= 15` chars/words) state **only visible facts**—never invent thoughts or relationships.

---

## 3. Structure & Pacing Breakdown

| Section | Structural Weight | Editorial Goal & Execution |
| :--- | :--- | :--- |
| **Cold Open (片头引子 — 二选一)** | Opening breath (`4–8 s` single beat *or* `6–8` flashes) | Must pass the **specificity test** with **sound on sec 0–1**:<br/>• **Archetype A — Candid Line / Sensory Open** *(poetic/daily/companion)*: 1 micro-detail or complete spoken hook (`4–8 s`, e.g., voice over black `0.8 s` into reveal) + overlay title.<br/>• **Archetype B — Action Teaser Montage** *(multi-event/travel)*: `6–8` distinct `0.5–0.9 s` shots (**shot 1 = strongest physical action, not static scenery**; optional `2–4` char verb tags like *"揉面" / "进炉"*). **Every teased event must pay off in the body**; if `< 6` distinct moments exist, use Archetype A. |
| **Act 1 — Cause & Arrival (起因 / 起)** | `~10%–20%` | Establish why we set out, who is here, and expectations (`3–5 s` establishing shots + natural dialogue/VO). |
| **Act 2 — Micro-Stories & Turn (小事 → 转折)** | `~65%–75%` (`× N` chapters) | **Strictly forward-chronology** chapters (`2–6` shots each). Build toward the **Unexpected Turn**: play the turn shot, human reaction, and pause *intact* without scenery cutaways. |
| **Act 3 — Concrete Close (落点 / 合)** | Final `~10%–15%` | Land on **one concrete detail, opening callback, post-wrap laugh, or imperfect truth** (*"有点咸" / "下次还来"*)—never preachy slogans. End BGM on phrase → linger room tone `1.0 s` → hold `0.5 s` after final word. |

---

## 4. Anti-Slideshow Rhythm, Cut Grammar & Breathing Room
- **Anti-Slideshow Beat Quota (`<= 30%`)**: Cap beat-synced stretches (arrivals, transit, post-turn release) at **`<= 30%` of runtime**, separated by **`>= 8 s`** of dialogue, live foley, or calm narrative shots. Never beat-cut during dialogue or the emotional turn.
- **Count vs. Screen-Time Inversion**: Short cuts (`< 1.5 s`) are seasoning (`~35%–40%` of shot count, `< 20%` of duration); steady `3–8 s` shots carry `~50%` of duration. Wait for decisive hand/body actions to settle before cutting.
- **Shot-Scale Mix**: Favor **`~60%` Medium/CU human & tactile detail** + **`~35%–40%` Wide/Establishing**; insert an environment breather every `15–25 s` of dense dialogue. Preserve purposeful handheld energy; exclude stray `9:16` phone clips from landscape Cold-Open Teasers (frame essential vertical beats via `2-up/3-up` or dimmed backdrop).
- **Speech, J/L-Cuts & Gentle `.yafx`**: Preserve **`500–1200 ms` natural pauses** and laughter (standard breath padding per `pacing-and-storyboard.md` §5). Use **`400–1000 ms` J/L-cuts** across locations. Hard cuts within scenes; organic `.yafx` (`400–700 ms`—S-curve dissolve, warm film-flash, soft defocus, pan-matched wipe) for time/place shifts.

---

## 5. Audio, "Quiet Drop" & BGM Taxonomy
- **2-State Envelope & Turn "Quiet Drop"**:
  1. **Dialogue & Tactile Foley**: Keep live room tone/action foley audible; run a clean section BGM envelope (`0.05–0.10` linear under dialogue, `0.15–0.22` under tactile foley, `0.40–0.65` on travel montages; `300 ms` pre-duck / `600 ms` recovery, `< 0.8 s` hysteresis).
  2. **The Turn "Quiet Drop"**: At the film's key unexpected turn or deepest emotional beat, **pull BGM out completely (or near-silent)** so raw location sound and voice carry the moment alone (1–2 times per vlog).
- **Structured BGM Style Reference & Continuity** (`BPM delta < 20` across tracks, or bridge via un-scored room tone):
  | Vlog Mood / Sub-Genre | Genre | Mood | Signature Instruments | Tempo (BPM) |
  | :--- | :--- | :--- | :--- | :--- |
  | **轻松日常 (Casual Daily)** | Indie pop | Cheerful, carefree | Ukulele, acoustic guitar | `100 – 115` |
  | **文艺治愈 (Cozy / Poetic)** | Acoustic folk | Warm, gentle | Fingerpicked guitar, piano, strings | `72 – 88` |
  | **美食探店 (Food & Café)** | Jazz / Bossa nova | Cozy, playful | Upright bass, brushed drums, Rhodes/piano | `95 – 112` |
  | **山野冰雪 (Alpine / Winter)** | Ambient cinematic | Serene, expansive | Piano, celesta, warm strings | `65 – 82` |
  | **海岛夏日 (Coastal / Summer)** | Tropical chill | Sunny, relaxed | Marimba, light percussion, clean guitar | `105 – 120` |
  | **城市漫游 (Urban Walk)** | Lo-fi hip-hop | Chill, reflective | Electric keys, soft boom-bap, vinyl texture | `80 – 95` |

---

## 6. Color, Time Stamps & Overlay Typography
- **Unified Color Grade**: Match per-clip exposure/WB + Log/HDR within each scene, then apply **one unified adjustment layer** for the chapter/film look.
- **Overlay Titles & Sparse Time Anchors**: Superimpose chapter headings on establishing shots (`8%` safe zone, `2.5–3.5 s`; zero dead black slates). Show subtle time anchors (e.g., `● 07:40`) **only when time (`> 30 min`) or location shifts** (`~2 s`, verified forward capture order—never bounce noon → night → noon). Keep subtitles baseline-locked in the lower safe band.

---

## 7. Genre-Specific Anti-Patterns (Avoid)
- ❌ Beat-cutting `> 30%` of the vlog into an empty "electronic photo album" or cutting before a key action lands.
- ❌ Inventing fake poetic captions/emotions or closing with preachy slogans (*"生活需要慢下来"*).
- ❌ Chronological file-dumps, time-traveling noon → night → noon, or teasing cold-open moments that never pay off.
- ❌ Dead full-black intertitle slates, raw unframed `9:16` in `16:9`, or wall-to-wall BGM erasing all room tone.

---

## 8. Elastic Phase Skeleton & Event Checkpoints

Derive `[start, end) ms` from **curated chapter count (`N`), complete dialogue/actions, and musical phrasing**:

| Phase / Slot & Cardinality | Shot Cadence | Duration Driver | Framing, Audio & Transition Grammar |
|---|---|---|---|
| **Cold Open** (`1` hold *or* `6–8` flashes) | `4–8 s` *or* `0.5–0.9 s`/shot | Candid hook line or peak physical action burst | Sound on sec `0–1`; live overlay title; exclude stray `9:16` from landscape teaser |
| **Act 1 · Arrival** (`1–3` shots) | `3–6 s`/shot | Establishing space + spoken intent | Wide → Medium; `400–1000 ms` J-cut; sparse time/place stamp; BGM enters softly |
| **Act 2 · Chapters** (`× N`, `2–6` shots) | `3–8 s` core + `< 1.5 s` accents | Real micro-events & dialogue (`<= 30%` beat quota) | `~60%` Medium/CU + `~40%` Wide breathers; L-cut VO over foley; organic `.yafx` (`400–700 ms`) on time/place shifts |
| **Act 2 Peak · Turn** (`1–3` intact) | Unhurried (`4–10 s+`) | Unexpected turn, human reaction & `500–1200 ms` pause | **Quiet Drop** (BGM pulls out, raw room tone & voice carry the moment); zero cutaways |
| **Act 3 · Resolve** (`1–2` shots) | `4–8 s` + tail | Callback detail or candid truth + 3-step resolve | BGM ends on phrase → room tone `1.0 s` → `0.5 s` post-word hold |

**Representative Checkpoints (1 Overview Sheet + 1–3 Frames)**:
1. **Cold-open title** — Safe-zone placement, typography restraint, Log/HDR color fidelity.
2. **Densest dialogue subtitle / mixed-aspect** — Baseline stability, `>= 4.5:1` contrast, face clearance, `2-up`/backdrop framing (`scale <= 1.8x`).
3. **Turn / closing resolve** — Unified adjustment-layer grade, unobtrusive time/place stamp, and `audio-inspect` (`--waveform` + `audio at`) verifying Turn Quiet Drop and room-tone tail.
