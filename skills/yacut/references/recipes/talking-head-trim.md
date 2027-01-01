# Recipe 1 — Talking-Head Silence-Trimmed Rough Cut + BGM

**Perception summary**: `audio analyze` found a dead-air pause at `3200–4800 ms` in `media/speaker.mp4` (`1920x1080`, 30 fps); contact sheet confirmed clean framing throughout. *(For `> 25` clips, use the Python assembly builder in [../long-form-scale.md](../long-form-scale.md) instead of hand-calculating cursors.)*

**Edit Script**:
- **Deliverable**: `1920x1080` SDR, `--workflow sdr_rec709`, `--preset youtube_1080p_sdr` (`-14 LUFS`), total `6200 ms`.
- **Shots**:
  - `seg-1`: `0..3250 ms` ← `speaker` `in: 0` (50 ms breath pad before cut, `fade_out: 25 ms`)
  - `seg-2`: `3250..6200 ms` ← `speaker` `in: 4750` (50 ms lead-in, `fade_in: 25 ms`)
- **Audio**: BGM `media/bgm.m4a` at `volume: 0.08` (under speech), `fade_in: 400`, `fade_out: 600`.
- **Checkpoints**: `1500 ms`, `3250 ms` (jump cut seam), `5500 ms`.

```json
{
  "version": 1,
  "canvas": { "width": 1920, "height": 1080 },
  "assets": {
    "speaker": "media/speaker.mp4",
    "bgm": "media/bgm.m4a"
  },
  "tracks": [
    {
      "id": "v-main",
      "kind": "video",
      "clips": [
        {
          "id": "seg-1",
          "type": "video",
          "asset": "speaker",
          "timeline": { "start": 0, "end": 3250 },
          "source": { "in": 0 }
        },
        {
          "id": "seg-2",
          "type": "video",
          "asset": "speaker",
          "timeline": { "start": 3250, "end": 6200 },
          "source": { "in": 4750 }
        }
      ]
    },
    {
      "id": "a-bgm",
      "kind": "audio",
      "clips": [
        {
          "id": "bgm-1",
          "type": "audio",
          "asset": "bgm",
          "timeline": { "start": 0, "end": 6200 },
          "source": { "in": 0 }
        }
      ]
    }
  ],
  "params": {
    "clips": {
      "seg-1": { "fade_out": 25 },
      "seg-2": { "fade_in": 25 },
      "bgm-1": { "volume": 0.08, "fade_in": 400, "fade_out": 600 }
    }
  }
}
```

```bash
yacut validate draft.json --resource-root . --workflow sdr_rec709 --preset youtube_1080p_sdr --json
yacut inspect-video draft.json --resource-root . -o work/sheet.jpg --contact-sheet 3x2 --json
```
