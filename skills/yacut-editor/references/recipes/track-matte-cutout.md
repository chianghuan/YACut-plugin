# Recipe 7 — Text & Shape Track Matte Cutout (with Adjustment Layer)

**Edit Script**:
- **Deliverable**: `1920x1080` SDR, `--workflow sdr_rec709`, `--preset youtube_1080p_sdr`, total `4000 ms`.
- **Shots**:
  - `v-bg`: dark studio backdrop `0..4000 ms` (`has_audio: false`).
  - `v-matte`: hidden `guide: true` video track holding a bold `type: "text"` title (`"YACUT"`) that scales smoothly from `0.9x` to `1.15x` over `4000 ms`. Because `guide: true`, it is not composited directly.
  - `v-fill`: ocean/fire hero footage `0..4000 ms` bound to `matte: { "track": "v-matte", "mode": "alpha" }` so the footage shows **only inside the giant letters** (use `"inv_alpha"` to punch a hole through the footage, or `"luma"` / `"inv_luma"` for grayscale matte videos).
  - `v-grade`: optional `adjustment: true` track applying `retro_prism.yafx` across the composited result for `1000..4000 ms`.
- **Multi-Outlet Note**: To drive a Track Matte from a multi-outlet `.yafx` effect's secondary port (instead of a separate `guide` track), replace `"track": "v-matte"` with `"from_effect": "<effect_id>", "port": "mask"`.
- **Checkpoints**: `500 ms` (crisp alpha cutout alignment), `2500 ms` (mid-scale cutout + adjustment grade).

```json
{
  "version": 1,
  "canvas": { "width": 1920, "height": 1080 },
  "assets": {
    "backdrop": "media/dark_bg.mp4",
    "hero_fill": "media/ocean_waves.mp4",
    "fx_grade": "packages/retro_prism.yafx"
  },
  "tracks": [
    {
      "id": "v-bg",
      "kind": "video",
      "clips": [
        {
          "id": "c-bg",
          "type": "video",
          "asset": "backdrop",
          "has_audio": false,
          "timeline": { "start": 0, "end": 4000 },
          "source": { "in": 0 }
        }
      ]
    },
    {
      "id": "v-matte",
      "kind": "video",
      "guide": true,
      "clips": [
        {
          "id": "c-title-mask",
          "type": "text",
          "timeline": { "start": 0, "end": 4000 },
          "text": "YACUT"
        }
      ]
    },
    {
      "id": "v-fill",
      "kind": "video",
      "matte": {
        "track": "v-matte",
        "mode": "alpha"
      },
      "clips": [
        {
          "id": "c-hero",
          "type": "video",
          "asset": "hero_fill",
          "timeline": { "start": 0, "end": 4000 },
          "source": { "in": 0 }
        }
      ]
    },
    {
      "id": "v-grade",
      "kind": "video",
      "adjustment": true,
      "effects": [
        { "id": "fx-adj-grade", "asset": "fx_grade" }
      ],
      "clips": [
        {
          "id": "c-adj-window",
          "type": "adjustment",
          "timeline": { "start": 1000, "end": 4000 }
        }
      ]
    }
  ],
  "params": {
    "clips": {
      "v-matte/c-title-mask": {
        "scale": {
          "keyframes": [
            { "t": 0, "v": 0.92, "easing": "ease_out" },
            { "t": 4000, "v": 1.15 }
          ]
        },
        "text_style": {
          "font_size": 260,
          "font_weight": 900,
          "color": "#FFFFFFFF"
        }
      }
    },
    "effects": {
      "fx-adj-grade": {
        "bypass": false,
        "args": {
          "strength": 0.45,
          "vignette": 0.35
        }
      }
    }
  }
}
```
