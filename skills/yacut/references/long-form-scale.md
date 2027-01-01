# Long-Form & Multi-Clip Scaling Playbook

Load whenever **any source clip `> 5 min` (`300,000 ms`)**, **cumulative speech footage `> 10 min` (`600,000 ms`)**, **OR the planned timeline exceeds `25` clips**. Prevents silent 5-minute audio truncation, `max_output_tokens` JSON cutoffs, context overflow, and ms arithmetic drift.

---

## 1. Chunked Audio Transcription (`> 5 min` Single Clip)

Host audio readers often default to a **`300,000 ms` (`5 min`) window** when bounds are omitted, silently dropping the tail.

1. **Split on Verified Silence**: Pick clean `yacut audio analyze --json` silence midpoints every **`240,000–300,000 ms` (`4–5 min`)**.
2. **Pass Explicit Bounds**: Read `work/<clip>_16k.wav` window-by-window (`[0, 284500)`, `[284500, 578000)`, …).
3. **Keep Source-Absolute Milliseconds**: Keep `start_ms`/`end_ms` in absolute source ms (window 2 starts `>= 284500`, never reset to `0`). Cross-check `< -35 dB` spans to avoid hallucinating speech over BGM/noise.
4. **Merge & Validate**: Save one `work/<clip>.asr.json` per clip and verify JSON (`python3 -m json.tool work/<clip>.asr.json > /dev/null`).

---

## 2. Subagent Context Isolation (`> 10 min` Cumulative Speech)

Never dump 30–60 min of raw word-level JSON into the main context:
- **Parallel subagents**: Spawn **1 subagent per speech clip** (`work/<clip>_16k.wav`, `duration_ms`, silence windows); each writes `work/<clip>.asr.json` to disk (§1) and returns **only a compact segment index** (`seg_id | start_ms..end_ms | 1-line summary | retake/filler tag`).
- **Single-agent fallback**: Transcribe one clip at a time directly to disk, extract a compact kept-segment table, and read only shortlisted ranges.

---

## 3. Anchor-Point Frame Sampling (`> 3 min` Single Clip in L2)

On clips `> 180,000 ms`, one `4x3` sheet misses mid-clip scene/posture/UI shifts. After L1 triage, sample **`1–2` targeted `--at <src_in_ms>` JPEG frames** per shortlisted section before setting `scale`/`x`/`y`.

---

## 4. Script-Assisted `draft.json` & Subtitle Remapping (`> 25` Clips)

Hand-computing `timeline.{start, end}` across `> 25` splices causes cumulative drift, tail overruns (`source.in + dur * speed > asset_duration_ms`), and broken subtitle sync. Author `work/build_draft.py` declaring only `ASSETS` and `PICKS`, computing clamped breath pads, integer cursors, LUFS volume, and timeline-remapped `work/timeline_captions.asr.json`:

```python
#!/usr/bin/env python3
import json, pathlib

ASSETS = {"clip1": {"path": "media/clip1.mp4", "duration_ms": 600000, "lufs": -20.4, "asr": "work/clip1.asr.json"}}
CANVAS, TARGET_LUFS = {"width": 1920, "height": 1080}, -16.0
PRE_PAD, POST_PAD, MERGE_GAP = 100, 180, 150  # word-ASR pads (60/60 for waveform cuts)
PICKS = [("clip1", 4200, 12850, 1.0, 1.00), ("clip1", 15300, 26100, 1.0, 1.12)]  # (aid, in, out, spd, scl)

spans = []
for aid, r_in, r_out, spd, scl in PICKS:
    s_in, s_out = max(0, int(r_in) - PRE_PAD), min(ASSETS[aid]["duration_ms"], int(r_out) + POST_PAD)
    if s_out <= s_in: continue
    if spans and spans[-1][0] == aid and spans[-1][3:5] == [spd, scl] and s_in <= spans[-1][2] + MERGE_GAP:
        spans[-1][2] = max(spans[-1][2], s_out)
    else:
        spans.append([aid, s_in, s_out, spd, scl])

asr = {k: json.loads(pathlib.Path(v["asr"]).read_text("utf-8")) for k, v in ASSETS.items() if v.get("asr") and pathlib.Path(v["asr"]).is_file()}
clips, params_clips, tl_segs, cursor = [], {}, [], 0

for i, (aid, s_in, s_out, spd, scl) in enumerate(spans, 1):
    dur = max(1, int((s_out - s_in) / spd))  # floor prevents tail overrun
    cid = f"seg-{i:03d}"
    clip = {"id": cid, "type": "video", "asset": aid, "timeline": {"start": cursor, "end": cursor + dur}, "source": {"in": s_in}}
    if spd != 1.0: clip.update({"speed": spd, "has_audio": False})  # True for WSOLA speech
    clips.append(clip)
    params_clips[cid] = {"scale": scl, "volume": round(10 ** ((TARGET_LUFS - ASSETS[aid]["lufs"]) / 20.0), 3), "fade_in": 25, "fade_out": 25}
    for seg in asr.get(aid, {}).get("segments", []):
        if seg["end_ms"] <= s_in or seg["start_ms"] >= s_out: continue
        proj = lambda t: cursor + max(0, min(dur, int((max(s_in, min(s_out, t)) - s_in) / spd)))
        mw = [{"word": w["word"], "start_ms": proj(w["start_ms"]), "end_ms": max(proj(w["start_ms"]) + 1, proj(w["end_ms"]))}
              for w in seg.get("words", []) if w["end_ms"] > s_in and w["start_ms"] < s_out]
        tl_segs.append({"id": str(len(tl_segs)), "start_ms": mw[0]["start_ms"] if mw else proj(seg["start_ms"]),
                        "end_ms": mw[-1]["end_ms"] if mw else max(proj(seg["start_ms"]) + 1, proj(seg["end_ms"])),
                        "text": "".join(w["word"] for w in mw) if mw else seg["text"], **({"words": mw} if mw else {})})
    cursor += dur

draft_assets = {k: v["path"] for k, v in ASSETS.items()}
tracks = [{"id": "v-main", "kind": "video", "clips": clips}]
if tl_segs:
    sub = "work/timeline_captions.asr.json"
    pathlib.Path(sub).parent.mkdir(parents=True, exist_ok=True)
    lang = next((a.get("language") for a in asr.values() if a.get("language")), "zh-Hans")
    pathlib.Path(sub).write_text(json.dumps({"language": lang, "segments": tl_segs}, ensure_ascii=False, indent=2) + "\n", "utf-8")
    draft_assets["sub_main"] = {"kind": "subtitle", "path": sub, "language": lang}
    tracks.append({"id": "sub-track", "kind": "subtitle", "language": lang, "default": True, "asset": "sub_main"})
pathlib.Path("draft.json").write_text(json.dumps({"version": 1, "canvas": CANVAS, "assets": draft_assets, "tracks": tracks, "params": {"clips": params_clips}}, ensure_ascii=False, indent=2) + "\n", "utf-8")
```

- **L1 tweaks**: patch `/params/...` directly in `draft.json` (`< 0.05 ms` hot-reload).
- **L2 ripple edits**: update `PICKS` and re-run `work/build_draft.py` so cursors and `timeline_captions.asr.json` shift in lockstep.
