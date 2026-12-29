# Recipe 3 — Beat-Synced Montage with `.yafx` Transition, Screen Flare & Time-Stretch

**Edit Script**:
- **Deliverable**: `1920x1080` SDR, `--workflow sdr_rec709`, `--preset youtube_1080p_sdr`, total `6000 ms`.
- **Shots**:
  - `c1`: `0..3000 ms` ← `shot_a` (`in: 1000`, `has_audio: false`)
  - `c2`: `3000..6000 ms` ← `shot_b` (`in: 1500`, `has_audio: false`, `speed: 1.25`)
  - Transition `tr-burn` (`600 ms`, `layout: "handle"`, `overflow: "freeze_edge"`) using `burn_wipe.yafx` between `c1` and `c2`.
  - Overlay `v-fx`: light-leak clip `2500..3700 ms` with `blend_mode: "screen"` and bell-curve opacity.
  - Audio `a-music`: music track `0..6000 ms` with `speed: 1.1`, `preserve_pitch: true`.
- **Checkpoints**: `1500 ms`, `3000 ms` (burn-wipe midpoint + flare peak), `4500 ms`.

```json
{
  "version": 1,
  "canvas": { "width": 1920, "height": 1080 },
  "assets": {
    "shot_a": "media/shot_a.mp4",
    "shot_b": "media/shot_b.mp4",
    "flare": "media/light_leak.mp4",
    "music": "media/track.m4a",
    "fx_burn": "packages/burn_wipe.yafx"
  },
  "tracks": [
    {
      "id": "v-main",
      "kind": "video",
      "clips": [
        {
          "id": "c1",
          "type": "video",
          "asset": "shot_a",
          "has_audio": false,
          "timeline": { "start": 0, "end": 3000 },
          "source": { "in": 1000 }
        },
        {
          "id": "c2",
          "type": "video",
          "asset": "shot_b",
          "has_audio": false,
          "speed": 1.25,
          "timeline": { "start": 3000, "end": 6000 },
          "source": { "in": 1500 }
        }
      ],
      "transitions": [
        {
          "id": "tr-burn",
          "from_clip": "c1",
          "to_clip": "c2",
          "duration": 600,
          "asset": "fx_burn",
          "layout": "handle",
          "alignment": 0.5,
          "overflow": "freeze_edge"
        }
      ]
    },
    {
      "id": "v-fx",
      "kind": "video",
      "clips": [
        {
          "id": "flare-1",
          "type": "video",
          "asset": "flare",
          "has_audio": false,
          "timeline": { "start": 2500, "end": 3700 },
          "source": { "in": 0 }
        }
      ]
    },
    {
      "id": "a-music",
      "kind": "audio",
      "clips": [
        {
          "id": "bgm-1",
          "type": "audio",
          "asset": "music",
          "speed": 1.1,
          "preserve_pitch": true,
          "timeline": { "start": 0, "end": 6000 },
          "source": { "in": 0 }
        }
      ]
    }
  ],
  "params": {
    "clips": {
      "flare-1": {
        "blend_mode": "screen",
        "opacity": {
          "keyframes": [
            { "t": 0, "v": 0.0, "easing": "ease_in_out" },
            { "t": 500, "v": 0.85, "easing": "ease_in_out" },
            { "t": 1200, "v": 0.0 }
          ]
        }
      },
      "bgm-1": { "volume": 0.65, "fade_in": 200, "fade_out": 500 }
    },
    "effects": {
      "tr-burn": {
        "bypass": false,
        "args": {
          "intensity": { "type": "f64", "value": 1.1 },
          "edge_width": { "type": "f64", "value": 0.1 },
          "edge_color": { "type": "rgba", "value": [1.0, 0.45, 0.1, 1.0] }
        }
      }
    }
  }
}
```
