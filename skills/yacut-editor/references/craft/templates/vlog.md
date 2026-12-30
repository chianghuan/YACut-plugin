# Industry Template: Narrative Vlog (Vlog 叙事)

Best for travel stories, daily life, studio/behind-the-scenes diaries, and documentary-style creator videos where **story, atmosphere, emotional pacing, and natural audio** matter more than rapid-fire cuts.

---

## 1. Deliverable Spec
- **Aspect Ratio**: `16:9` (`1920x1080` or `3840x2160`) default for YouTube / Bilibili; `9:16` (`1080x1920`) for vertical mini-vlogs (use 3-Zone Framing if source clips are landscape).
- **FPS**: `24 fps` or `30 fps` (preserve native cinematic cadence).
- **Typical Duration**: Derived organically from curated story chapters & target compression ratio (`8:1–15:1`—commonly `1–3 min` mini-vlog or `5–15 min` full story vlog; never force a shoot into an arbitrary fixed timestamp).
- **Loudness Target**: `-14 LUFS` (YouTube / Bilibili).

---

## 2. Sub-Genre Calibration & Unscripted Story Discovery

### Dominant Sub-Genre Rule (User Intent Overrides Clip Counts)
Pick **one dominant sub-genre** to govern the whole film's rhythm; borrow faster/slower pacing (e.g., a `<= 30 s` sport burst inside a travel trip) only for a bounded chapter:
- **Travel (旅行)**: Focus on *expectation vs. reality*, weather/road shifts, and people met—avoid sterile landmark checklists.
- **Hiking / Outdoor (徒步户外)**: Keep the physical struggle (breathing, footsteps, changing sky, remaining distance)—never cut away everything except summit postcards.
- **Daily / Workday (日常 / 打工人)**: Anchor on time passing (`07:20` → `12:30` → `21:40`), tactile small details, and 1–2 honest human remarks—not robotic productivity flexing.
- **Cooking / Craft (下厨 / 手作)**: Focus on hands, heat, sizzle/chop foley, and who shares the result—not a dry recipe manual.
- **Companion / Family / Pets (陪伴)**: Let complete spoken exchanges, reactions, and imperfect laughter play out unhurriedly.

### Proactive Story Discovery *(Unscripted Footage — No Interrogation Loop)*
Raw vlogs have no script—listen to all spoken audio/transcripts first rather than asking the user blank questions upfront:
1. **Lead With an Evidence-Backed Proposal**: Complete L0/L1 audio + word-level ASR triage and candidate visual checks first, then **propose 1 recommended storyline + Turn / Emotional Hold directly** (or deliver the initial cut straight to interactive preview with a brief 1-line note inviting overrides if another moment mattered more). Ask upfront **only** when a long repeated silent scene is completely ambiguous and critical to keep/drop.
2. **Zero Fabrication**: Side notes on silent shots (`<= 15` chars/words) must state **only visible facts**—never invent unrecorded thoughts or relationships.

---

## 3. Structure & Pacing Breakdown

| Section | Structural Weight | Editorial Goal & Execution |
| :--- | :--- | :--- |
| **Cold Open (片头引子 — 二选一)** | Opening breath (`4–8 s` single beat *or* `6–8` flashes) | Must pass the **specificity test** (unusable on any other folder) with **sound on second 0–1**:<br/>• **Archetype A — Candid Line / Sensory Open** *(poetic / daily / companion)*: 1 distinct micro-detail or complete spoken hook line (`4–8 s`, e.g., voice over black for `0.8 s` into reveal) + clean overlay title.<br/>• **Archetype B — Action Teaser Montage** *(multi-event day / travel)*: `6–8` distinct `0.5–0.9 s` shots (**shot 1 = strongest physical action, not static scenery**; optional `2–4` char verb tags like *"揉面" / "进炉"*). **Every teased event must pay off in the body**; if `< 6` distinct moments exist, use Archetype A instead. |
| **Act 1 — Cause & Arrival (起因 / 起)** | `~10% – 20%` *(scales with setup)* | Establish why we set out, who is here, and initial expectations (`3–5 s` establishing shots + natural dialogue/VO, recording cues trimmed). |
| **Act 2 — Micro-Stories & Turn (小事 → 转折)** | `~65% – 75%` *(`× N` chapters)* | Group into **strictly forward-chronology** chapters (`2–6` shots each). Build toward the **Unexpected Turn**: play the turn shot, human reaction, and pause *intact* without interrupting scenery cutaways. |
| **Act 3 — Concrete Close (落点 / 合)** | Final `~10% – 15%` | Land on **one concrete detail, callback to the opening frame, post-wrap candid laugh, or imperfect truth** (*"有点咸" / "下次还来"*)—never preachy life-lesson slogans. End BGM on phrase → linger room tone `1.0 s` → hold `0.5 s` after final word. |

---

## 4. Anti-Slideshow Rhythm, Cut Grammar & Breathing Room
- **Anti-Slideshow Beat Quota (`<= 30%`)**: AI loves cutting every drum beat into a forgettable photo slideshow. Cap beat-synced stretches (arrivals, transit, post-turn release) at **`<= 30%` of runtime**, separated by **`>= 8 s`** of dialogue, live foley, or calm narrative shots. Never beat-cut during dialogue or the emotional turn.
- **Count vs. Screen-Time Inversion**: Short cuts (`< 1.5 s`) are seasoning (~35%–40% of shot count, `< 20%` of duration), while steady `3–8 s` shots (complete actions, full sentences, human reactions) carry `~50%` of total duration. Wait for decisive hand/body actions to settle before cutting, even if a musical beat arrives early.
- **Shot-Scale & Subject Mix *(Flexible Prior)***: Favor **`~60%` Medium / Close-Up human & tactile detail shots** interleaved with **`~35%–40%` Wide / Establishing shots**; insert a calm environment breather every `15–25 s` of dense dialogue. Preserve lively handheld tracking/turning motion; drop only aimless blur, pocket misfires, and redundant retakes (`8:1`–`15:1` compression).
- **Mixed-Orientation Phone Clips (`9:16` in `16:9`)**: Exclude stray vertical clips from the Cold-Open Teaser; frame irreplaceable vertical story beats via `2-up / 3-up` split-screen or dimmed backdrop (`opacity: 0.25–0.35`, `scale <= 1.8x`).
- **Speech & J/L-Cuts**: Preserve natural pauses (`500–1200 ms`) and laughter (`40–80 ms` waveform edge or `80–120 ms` pre / `150–220 ms` post word-ASR padding, protecting soft leading syllables). Use **J-cuts / L-cuts (`400–1000 ms`)** to bridge locations and let thoughts finish over B-roll.
- **Transitions (Select or Generate Gentle `.yafx`)**: Default to hard cuts within a scene; for time/location shifts, select or author an organic `.yafx` transition (`400–700 ms`—e.g., S-curve `cross_dissolve.yafx`, warm film-flash, soft defocus, or pan-matched directional wipe).

---

## 5. Audio, "Quiet Drop" & BGM Taxonomy
- **Section BGM Envelope & Turn "Quiet Drop"**:
  1. **Dialogue & Tactile Foley**: `20–30 ms` splice micro-fades; level dialogue clips via measured LUFS and keep live room tone/action foley audible. Use a **clean 2-state section BGM envelope** (`0.05–0.10` linear under dialogue chapters, `0.15–0.22` under tactile foley chapters, `0.40–0.65` on visual travel montages; `300 ms` pre-duck / `600 ms` recovery, `< 0.8 s` pause hysteresis).
  2. **The Turn "Quiet Drop"**: At the film's key unexpected turn or deepest emotional beat, **pull BGM out completely (or near-silent)** so raw location sound and voice carry the moment alone before music gently re-enters (use 1–2 times per vlog).
- **Structured BGM Style Reference & Continuity**:
  | Vlog Mood / Sub-Genre | Genre | Mood | Signature Instruments | Tempo (BPM) |
  | :--- | :--- | :--- | :--- | :--- |
  | **轻松日常 (Casual Daily)** | Indie pop | Cheerful, carefree | Ukulele, acoustic guitar | `100 – 115` |
  | **文艺治愈 (Cozy / Poetic)** | Acoustic folk | Warm, gentle | Fingerpicked guitar, piano, strings | `72 – 88` |
  | **美食探店 (Food & Café)** | Jazz / Bossa nova | Cozy, playful | Upright bass, brushed drums, Rhodes/piano | `95 – 112` |
  | **山野冰雪 (Alpine / Winter)** | Ambient cinematic | Serene, expansive | Piano, celesta, warm strings | `65 – 82` |
  | **海岛夏日 (Coastal / Summer)** | Tropical chill | Sunny, relaxed | Marimba, light percussion, clean guitar | `105 – 120` |
  | **城市漫游 (Urban Walk)** | Lo-fi hip-hop | Chill, reflective | Electric keys, soft boom-bap, vinyl texture | `80 – 95` |
  - Single track is safest for `< 3 min`; across multiple tracks keep **`BPM delta < 20`** or bridge across an un-scored room-tone scene.

---

## 6. Color, Time Stamps & Overlay Typography
- **Color Continuity**: Match exposure/white balance per clip within each scene and convert Log/HDR properly, then apply **one unified adjustment layer** for the chapter/film look rather than duplicating identical color filters across every shot.
- **Overlay Titles & Sparse Time Anchors (No Dead Black Slates)**: Superimpose chapter headings onto establishing shots (`8%` safe zone, `2.5–3.5 s`, `ease_out`/`ease_in`). Show subtle time anchors (e.g., `● 07:40`) **only when time (`> 30 min`) or location shifts** (`~2 s` hold, verified capture order—never bounce noon → night → noon). Keep subtitles baseline-locked in the lower safe zone (shift to upper safe zone only across a whole close-up hands chapter if needed, never bouncing line-by-line).

---

## 7. Genre-Specific Anti-Patterns (Avoid)
- ❌ Beat-cutting >30% of the vlog into an empty "electronic photo album" or cutting away before a key action lands.
- ❌ Inventing fake poetic captions/emotions not spoken or witnessed, or closing with preachy slogans (*"生活需要慢下来"*).
- ❌ Chronological file-dumps, time-traveling noon → night → noon, or teasing cold-open moments that never appear in the film.
- ❌ Dead full-black intertitle slates, raw unframed `9:16` clips in a `16:9` montage, or wall-to-wall BGM erasing all room tone.

---

## 8. Elastic Phase Skeleton & Event Checkpoints

Derive actual `[start, end) ms` timestamps in your Edit Script from **curated chapter count (`N`), complete dialogue/actions, and musical phrasing**—never squeeze a multi-chapter shoot into a fixed 5-shot toy duration:

| Phase / Slot & Cardinality | Shot Cadence | Duration Driver | Framing, Audio & Transition Grammar |
|---|---|---|---|
| **Cold Open** (`1` hold *or* `6–8` flashes) | `4–8 s` *or* `0.5–0.9 s`/shot | Complete candid hook line or peak physical action burst | Sound on sec `0–1`; live overlay title (`ease_out`); exclude stray `9:16` from landscape teaser |
| **Act 1 · Arrival** (`1–3` shots) | `3–6 s` / shot | Establishing space + spoken departure/intent completion | Wide → Medium; J-cut voice (`400–1000 ms` lead); sparse time/place stamp; BGM enters softly |
| **Act 2 · Chapters** (`× N` chapters, `2–6` shots each) | `3–8 s` core + `< 1.5 s` accents | Real micro-events & full dialogue exchanges (`<= 30%` beat-cut quota) | `~60%` Medium/CU human detail + `~40%` Wide breathers; L-cut VO over foley B-roll; organic `.yafx` bridge (`400–700 ms`) on time/place shifts |
| **Act 2 Peak · Turn** (`1–3` intact shots) | Unhurried (`4–10 s+`) | Full unexpected turn, human reaction & `500–1200 ms` natural pause | **Quiet Drop** (BGM pulls out, raw location sound & voice carry the moment); zero cutaway interruption |
| **Act 3 · Resolve** (`1–2` shots) | `4–8 s` + audio tail | Callback detail or candid closing truth + 3-step audio resolve | BGM ends on musical phrase → room tone lingers `1.0 s` → `0.5 s` post-word hold before fade |

**Representative Checkpoints (1 Overview Sheet + 1–3 Frames)**:
1. **Cold-open title frame** — Safe-zone placement, typography restraint, and Log/HDR color conversion fidelity.
2. **Densest dialogue subtitle / mixed-aspect frame** — Baseline stability, `>= 4.5:1` contrast, face clearance, and `2-up`/backdrop framing (`scale <= 1.8x`).
3. **Turn / closing resolve frame** — Consistent scene exposure/white-balance grade and unobtrusive time/place overlay.
