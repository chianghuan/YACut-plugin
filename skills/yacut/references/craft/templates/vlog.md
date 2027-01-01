# Narrative Vlog (Vlog 叙事)

For travel stories, daily/workday diaries, cooking/craft, and documentary creator pieces where **story, atmosphere, emotional pacing, and natural room tone** outweigh rapid-fire NLE cuts.

## 1. Deliverable Spec
- **Canvas & FPS**: `16:9` (`1920x1080` / `3840x2160`) default, or `9:16` (`1080x1920`, 3-Zone Framing for wide clips); `24` or `30 fps` (keep native cadence).
- **Duration & Loudness**: `8:1–15:1` compression (`1–3 min` mini-vlog; `5–15 min` story vlog) from curated chapters. Target `-14 LUFS`.

## 2. Sub-Genre Calibration & Unscripted Story Discovery
Pick **one dominant sub-genre** for the spine (borrow alternate pacing only inside a `<= 30 s` chapter; user intent overrides clip counts):
- **Travel (旅行)**: Expectation vs. reality, weather/road shifts, people met—not landmark checklists.
- **Hiking / Outdoor (徒步户外)**: Physical struggle (breathing, footsteps, sky shifts, remaining distance)—not only summit postcards.
- **Daily / Workday (日常/打工人)**: Time passing (`07:20 → 12:30 → 21:40`), tactile details, 1–2 honest remarks—not productivity flexing.
- **Cooking / Craft (下厨/手作)**: Hands, heat, sizzle/chop foley, and who shares it—not a dry recipe.
- **Companion / Family / Pets (陪伴)**: Unhurried exchanges, reactions, and imperfect laughter.

**Proactive Story Discovery**: Run `audio-inspect` (L0/L1 loudness + word-ASR) and `video-inspect` (`--detect-scenes` + `--contact-sheet auto --by-scene` for chapters, `static_ranges`, `black_frames`), then **propose 1 storyline + Turn / Emotional Hold directly** (or deliver initial cut with a 1-line invite for overrides). Ask upfront only when a long repeated silent scene is genuinely ambiguous. Silent-shot notes (`<= 15` chars/words) state only visible facts—never invent thoughts.

## 3. Structure, Elastic Phase Skeleton & Pacing
Derive `[start, end) ms` from curated chapter count (`N`), complete dialogue/actions, and musical phrasing:

| Phase & Cardinality | Weight / Cadence | Editorial Goal, Audio & Transition Grammar |
| :--- | :--- | :--- |
| **Cold Open (二选一)** (`1` hold *or* `6–8` flashes) | `4–8 s` *or* `0.5–0.9 s`/shot | Sound on sec `0–1`. **A — Candid Line/Sensory** *(poetic/daily/companion)*: 1 micro-detail or spoken hook (e.g., voice over `0.8 s` black into reveal) + overlay title. **B — Action Teaser** *(multi-event/travel)*: `6–8` flashes (**shot 1 = strongest physical action, not static scenery**; opt. `2–4` char verb tags *"揉面"/"进炉"*). Every tease must pay off (`< 6` moments → A); exclude stray `9:16` clips from landscape teasers. |
| **Act 1 · Arrival (起因/起)** (`1–3` shots) | `~10%–20%` · `3–6 s`/shot | Why we set out, who is here, expectations. Wide → Medium; `400–1000 ms` J-cut; sparse time/place stamp; soft BGM entry. |
| **Act 2 · Chapters (小事)** (`× N`, `2–6` shots) | `~65%–75%` · `3–8 s` core + `< 1.5 s` accents | **Forward-chronology only**. `~60%` Medium/CU tactile & human detail + `~35%–40%` Wide breathers (1 breather per `15–25 s` of dense dialogue). L-cut VO over foley; organic `.yafx` (`400–700 ms`: S-curve dissolve, warm film-flash, soft defocus, pan-matched wipe) on time/place shifts; hard cuts within scenes. |
| **Act 2 Peak · Turn (转折)** (`1–3` intact) | Unhurried (`4–10 s+`) | Play unexpected turn, reaction, and **`500–1200 ms` pause** intact with zero cutaways. **Turn Quiet Drop**: pull BGM out completely/near-silent so raw room tone + voice carry alone (1–2×/vlog). |
| **Act 3 · Close (落点/合)** (`1–2` shots) | `~10%–15%` · `4–8 s` + tail | Land on 1 concrete detail, callback, post-wrap laugh, or imperfect truth (*"有点咸"/"下次还来"*)—no preachy slogans. BGM ends on phrase → `1.0 s` room tone → `0.5 s` post-word hold. |

## 4. Rhythm, Audio Envelope & BGM Reference
- **Anti-Slideshow Beat Quota (`<= 30%`)**: Cap beat-synced cuts (arrivals, transit, release) at `<= 30%` of runtime, separated by `>= 8 s` of dialogue, live foley, or calm shots; never beat-cut during dialogue or the Turn.
- **Count vs. Duration & Mixed-Aspect**: `< 1.5 s` accents = `~35%–40%` of count (`< 20%` duration); `3–8 s` shots = `~50%` duration. Wait for decisive hand/body actions to land. Keep handheld energy; frame essential `9:16` beats in `16:9` via `2-up/3-up` or dimmed backdrop (`scale <= 1.8x`). Bridge locations with `400–1000 ms` J-cut / L-cut audio.
- **2-State BGM Envelope**: Keep live room tone/foley audible. BGM linear gain: `0.05–0.10` under dialogue, `0.15–0.22` under tactile foley, `0.40–0.65` on travel montages (`300 ms` pre-duck / `600 ms` recovery, `< 0.8 s` hysteresis). Keep `BPM delta < 20` across tracks or bridge via un-scored room tone:
  | Mood / Sub-Genre | Genre · Mood | Signature Instruments | BPM |
  | :--- | :--- | :--- | :---: |
  | **轻松日常** | Indie pop · cheerful | Ukulele, acoustic guitar | `100–115` |
  | **文艺治愈** | Acoustic folk · warm | Fingerpicked guitar, piano, strings | `72–88` |
  | **美食探店** | Jazz / Bossa nova · cozy | Upright bass, brushed drums, Rhodes | `95–112` |
  | **山野冰雪** | Ambient cinematic · serene | Piano, celesta, warm strings | `65–82` |
  | **海岛夏日** | Tropical chill · sunny | Marimba, light percussion, clean guitar | `105–120` |
  | **城市漫游** | Lo-fi hip-hop · reflective | Electric keys, soft boom-bap, vinyl | `80–95` |

## 5. Color, Typography, Anti-Patterns & Checkpoints
- **Color & Anchors**: Match per-clip exposure/WB + Log/HDR per scene, then apply **one unified adjustment layer**. Superimpose chapter headings on establishing shots (`8%` safe zones, `2.5–3.5 s`; zero black slates). Show subtle time stamps (`● 07:40`, `~2 s`) **only on time (`> 30 min`) or location shifts** in verified forward order. Lock subtitle baseline in lower safe band.
- **Avoid**: Beat-cutting `> 30%`; cutting before actions land; fabricated captions or preachy closers (*"生活需要慢下来"*); chronological file-dumps or noon→night→noon jumps; unfulfilled teases; raw `9:16` pillarboxes; wall-to-wall BGM erasing room tone.
- **Checkpoints**: (1) Cold-open title (`8%` safe zones, Log/HDR color); (2) Densest dialogue/mixed-aspect (locked baseline, `>= 4.5:1` contrast, face clearance, `2-up`/backdrop `scale <= 1.8x`); (3) Turn & close (unified grade, time stamp, `audio-inspect --waveform` + `audio at` confirming Turn Quiet Drop and `1.0 s` room-tone tail).
