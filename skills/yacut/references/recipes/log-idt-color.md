# Recipe 4 — Multi-Camera Log IDT 3D LUT + Untagged Color Override

**Edit Script**:
- **Deliverable**: `1920x1080` SDR, `--workflow sdr_rec709`, `--preset youtube_1080p_sdr`, total `8000 ms`.
- **Color plan**: Apply `luts/dlogm_to_rec709.cube` IDT on drone Log clip (`dlog_cam`), and explicitly tag untagged capture (`legacy_cam`) as BT.709 limited via `color_override`.

```json
{
  "version": 1,
  "canvas": { "width": 1920, "height": 1080 },
  "assets": {
    "dlog_cam": {
      "path": "media/drone_dlogm.mov",
      "idt": {
        "lut": "luts/dlogm_to_rec709.cube",
        "output_transfer": "bt709",
        "output_primaries": "bt709"
      }
    },
    "legacy_cam": {
      "path": "media/untagged_capture.mp4",
      "color_override": {
        "primaries": "bt709",
        "transfer": "bt709",
        "matrix": "bt709",
        "range": "limited"
      }
    }
  },
  "tracks": [
    {
      "id": "v-main",
      "kind": "video",
      "clips": [
        {
          "id": "c1",
          "type": "video",
          "asset": "dlog_cam",
          "timeline": { "start": 0, "end": 4000 },
          "source": { "in": 0 }
        },
        {
          "id": "c2",
          "type": "video",
          "asset": "legacy_cam",
          "timeline": { "start": 4000, "end": 8000 },
          "source": { "in": 0 }
        }
      ]
    }
  ]
}
```
