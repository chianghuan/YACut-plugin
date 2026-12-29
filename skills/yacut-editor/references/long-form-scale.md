# Long-Form & Multi-Clip Scaling Playbook

Load this playbook whenever **any source clip `> 5 min` (`300,000 ms`)**, **cumulative speech-bearing footage `> 10 min` (`600,000 ms`)**, **OR the planned timeline exceeds `25` clips**. These rules eliminate silent 5-minute audio truncation, `max_output_tokens` JSON cutoffs, context overflow, and millisecond arithmetic drift.

---

## 1. Chunked Audio Transcription (`> 5 min` Single Clip)

Many host file-reading tools default to a **`300,000 ms` (`5 min`) audio window** when start/end timestamps are omitted—silently dropping the rest of the clip—and emitting `> 5 min` of dense word-level JSON in one turn risks `max_output_tokens` truncation.

1. **Split Only on Verified Silence**: Inspect `yacut audio analyze --json` silence intervals first and pick clean silence midpoints every **`240,000–300,000 ms` (`4–5 min`)** so you never slice mid-sentence.
2. **Pass Explicit Window Bounds**: Read `work/<clip>_16k.wav` window-by-window with explicit start/end ms (e.g., `[0, 284500)`, then `[284500, 578000)`, etc.).
3. **Preserve Source-Absolute Milliseconds**: Keep every `start_ms` and `end_ms` in **absolute source-clip milliseconds** (window 2 timestamps start at `>= 284500`, never reset to `0`). Cross-check against `audio analyze` low-energy spans (`< -35 dB`) so BGM or room noise is never hallucinated as dialogue.
4. **Merge & Syntax-Check on Disk**: Save one merged `work/<clip>.asr.json` per source clip and verify valid JSON (`python3 -m json.tool work/<clip>.asr.json > /dev/null`).

---

## 2. Subagent Context Isolation (`> 10 min` Cumulative Speech)

Never dump 30–60 minutes of raw word-level JSON into the main editing context:

- **When subagents are available**: Spawn **1 parallel subagent per speech-bearing clip**, passing `work/<clip>_16k.wav`, clip `duration_ms` (`probe`), and `audio analyze` silence windows. Each subagent writes `work/<clip>.asr.json` directly to disk (following Section 1) and returns **only a compact segment index** (`seg_id | start_ms..end_ms | 1-line summary | retake/filler tag`)—**never** full word-level JSON text.
- **When running single-agent**: Process one clip at a time directly to `work/<clip>.asr.json`, extract a compact kept-segment table, and read only shortlisted segment ranges when planning cuts.

---

## 3. Anchor-Point Frame Sampling (`> 3 min` Single Clip in L2)

On clips `> 180,000 ms` (`3 min`), a single `4x3` contact sheet samples only 1 frame every `15–50+ s` and misses mid-clip scene switches, posture shifts, or UI window changes. After L1 text triage selects candidate segments, extract **`1–2` targeted `--at <src_in_ms>` JPEG frames** per shortlisted section to verify actual framing, face height, and active UI regions before choosing `scale`/`x`/`y`.

---

## 4. Script-Assisted `draft.json` & Subtitle Remapping (`> 25` Clips)

Hand-calculating `timeline.{start, end}` across `> 25` splices causes cumulative arithmetic drift, tail overruns (`source.in + dur * speed > asset_duration_ms`), and broken subtitle sync (an uncut source `.asr.json` falls out of sync after the very first cut).

Write a self-contained `work/build_draft.py` where you specify **only editorial `PICKS`**, and let Python deterministically compute clamped breath margins, integer timeline cursors, LUFS dialogue leveling, and **timeline-remapped `work/timeline_captions.asr.json`**:

```python
#!/usr/bin/env python3
"""Deterministic Draft v1 + timeline-remapped .asr.json builder for >25-clip edits."""
import json
import pathlib

# 1. Fill from `yacut probe` + `yacut audio analyze` (relative POSIX paths from --resource-root)
ASSETS = {
    "clip1": {"path": "media/clip1.mp4", "duration_ms": 600000, "lufs": -20.4, "asr": "work/clip1.asr.json"},
    "clip2": {"path": "media/clip2.mp4", "duration_ms": 600000, "lufs": -17.8, "asr": "work/clip2.asr.json"},
}
CANVAS = {"width": 1920, "height": 1080}  # or {"preset": "1080p", "aspect": "9:16"}
TARGET_LUFS = -16.0
PRE_PAD_MS, POST_PAD_MS, MERGE_GAP_MS = 100, 180, 150  # word-ASR breath pads (use 60/60 for waveform cuts)

# 2. Editorial picks: (asset_id, raw_speech_start_ms, raw_speech_end_ms, speed, scale)
PICKS = [
    ("clip1", 4200, 12850, 1.0, 1.00),
    ("clip1", 15300, 26100, 1.0, 1.12),
    ("clip2", 30000, 46000, 2.5, 1.00),  # e.g. 2.5x silent UI wait
]

# Clamp breath margins and auto-merge micro-gaps (<150 ms) on identical-setting same-asset cuts
spans = []
for aid, raw_in, raw_out, spd, scl in PICKS:
    dur_cap = ASSETS[aid]["duration_ms"]
    s_in = max(0, int(raw_in) - PRE_PAD_MS)
    s_out = min(dur_cap, int(raw_out) + POST_PAD_MS)
    if s_out <= s_in:
        continue
    if spans and spans[-1][0] == aid and spans[-1][3] == spd and spans[-1][4] == scl and s_in <= spans[-1][2] + MERGE_GAP_MS:
        spans[-1][2] = max(spans[-1][2], s_out)
    else:
        spans.append([aid, s_in, s_out, spd, scl])

asr_cache = {
    aid: json.loads(pathlib.Path(m["asr"]).read_text("utf-8"))
    for aid, m in ASSETS.items()
    if m.get("asr") and pathlib.Path(m["asr"]).is_file()
}

clips, params_clips, timeline_segs = [], {}, []
cursor = 0
for idx, (aid, s_in, s_out, spd, scl) in enumerate(spans, 1):
    # Floor division guarantees: s_in + dur * spd <= s_out <= asset_duration_ms
    dur = max(1, int((s_out - s_in) / spd))
    cid = f"seg-{idx:03d}"
    clip = {
        "id": cid,
        "type": "video",
        "asset": aid,
        "timeline": {"start": cursor, "end": cursor + dur},
        "source": {"in": s_in},
    }
    if spd != 1.0:
        clip["speed"] = spd
        clip["has_audio"] = False  # mute accelerated wait/typing noise; set True for WSOLA speech
    clips.append(clip)

    vol = round(10 ** ((TARGET_LUFS - ASSETS[aid]["lufs"]) / 20.0), 3)
    params_clips[cid] = {"scale": scl, "volume": vol, "fade_in": 25, "fade_out": 25}

    # Project overlapping source ASR segments/words onto edited timeline [cursor, cursor + dur)
    for seg in asr_cache.get(aid, {}).get("segments", []):
        words = [w for w in seg.get("words", []) if w["end_ms"] > s_in and w["start_ms"] < s_out]
        if words:
            mapped_words = []
            for w in words:
                ws = cursor + max(0, min(dur - 1, int((max(s_in, w["start_ms"]) - s_in) / spd)))
                we = cursor + max(ws - cursor + 1, min(dur, int((min(s_out, w["end_ms"]) - s_in) / spd)))
                mapped_words.append({"word": w["word"], "start_ms": ws, "end_ms": we})
            timeline_segs.append({
                "id": str(len(timeline_segs)),
                "start_ms": mapped_words[0]["start_ms"],
                "end_ms": mapped_words[-1]["end_ms"],
                "text": "".join(w["word"] for w in mapped_words),
                "words": mapped_words,
            })
        elif seg["end_ms"] > s_in and seg["start_ms"] < s_out:
            ts = cursor + max(0, min(dur - 1, int((max(s_in, seg["start_ms"]) - s_in) / spd)))
            te = cursor + max(ts - cursor + 1, min(dur, int((min(s_out, seg["end_ms"]) - s_in) / spd)))
            timeline_segs.append({"id": str(len(timeline_segs)), "start_ms": ts, "end_ms": te, "text": seg["text"]})

    cursor += dur

draft_assets = {aid: m["path"] for aid, m in ASSETS.items()}
tracks = [{"id": "v-main", "kind": "video", "clips": clips}]
if timeline_segs:
    sub_rel = "work/timeline_captions.asr.json"
    pathlib.Path(sub_rel).parent.mkdir(parents=True, exist_ok=True)
    lang = next((a.get("language") for a in asr_cache.values() if a.get("language")), "zh-Hans")
    pathlib.Path(sub_rel).write_text(
        json.dumps({"language": lang, "segments": timeline_segs}, ensure_ascii=False, indent=2) + "\n",
        "utf-8",
    )
    draft_assets["sub_main"] = {"kind": "subtitle", "path": sub_rel, "language": lang}
    tracks.append({"id": "sub-track", "kind": "subtitle", "language": lang, "default": True, "asset": "sub_main"})

draft = {"version": 1, "canvas": CANVAS, "assets": draft_assets, "tracks": tracks, "params": {"clips": params_clips}}
pathlib.Path("draft.json").write_text(json.dumps(draft, ensure_ascii=False, indent=2) + "\n", "utf-8")
print(f"Built draft.json: {len(clips)} clips, {cursor} ms ({cursor / 1000:.1f} s), {len(timeline_segs)} caption segments")
```

### Review Deck Iteration With `work/build_draft.py`
- **L1 look/audio tweaks** (framing `x`/`y`/`scale`, `volume`, `text_style`, `.yafx` `args`): edit `/params/...` directly inside `draft.json` (`< 0.05 ms` atomic hot-reload).
- **L2 structural ripple edits** (deleting, inserting, trimming, or reordering clips): edit `PICKS` in `work/build_draft.py` and re-run it (`< 0.1 s`) so all downstream `timeline.{start, end}` cursors and `work/timeline_captions.asr.json` timestamps shift in lockstep—then preserve any custom L1 `params` tracks/overlays.
